const mongoose = require("mongoose");
const Announcement = require("../models/announcement");
const { Staff, Student } = require("../../models/models");

const AUDIENCES = ["all", "staff", "parents"];
// New announcements can target everyone or hand-picked students. (Announcements
// saved earlier with mode "levels" are still delivered and tracked unchanged.)
const TARGET_MODES = ["all", "students"];
const MAX_TARGET_STUDENTS = 5000;
const COLOR_RE = /^#[0-9a-f]{3,8}$/i;
const STYLE_COLOR_KEYS = [
  "headerColor",
  "headerTextColor",
  "bodyColor",
  "bodyTextColor",
  "footerColor",
  "footerTextColor",
  "buttonColor",
  "buttonTextColor",
];

const isId = (v) => mongoose.isValidObjectId(v);
const fail = (status, message) => Object.assign(new Error(message), { status });

// Fields users must never receive: other people's ids and the target lists.
const PUBLIC_EXCLUDE = "-seen -seenBy -studentTarget";

// ─────────────────────────────────────────────────────────────────────────────
// Targeting
// ─────────────────────────────────────────────────────────────────────────────

/** Does this announcement apply to this person?  person: { type, id, level } */
function appliesTo(a, person) {
  if (person.type === "staff") {
    return a.audience === "all" || a.audience === "staff";
  }
  if (person.type === "parents") {
    if (a.audience !== "all" && a.audience !== "parents") return false;
    const t = a.studentTarget || {};
    const mode = t.mode || "all"; // announcements created before targeting
    if (mode === "all") return true;
    if (mode === "levels")
      return !!person.level && (t.levels || []).includes(person.level);
    if (mode === "students")
      return (t.students || []).some((s) => String(s) === String(person.id));
  }
  return false;
}

/** Looks a user id up as a student first, then as staff. */
async function resolvePerson(userId) {
  if (!isId(userId)) return null;
  const student = await Student.findById(userId)
    .select("name registerNo level archive")
    .lean();
  if (student) {
    // archived students are no longer part of any audience
    if (student.archive === true) return null;
    return { type: "parents", id: String(student._id), level: student.level };
  }
  const staff = await Staff.findById(userId).select("isActive").lean();
  if (staff) {
    if (staff.isActive === false) return null;
    return { type: "staff", id: String(staff._id) };
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Create
// ─────────────────────────────────────────────────────────────────────────────

async function buildAnnouncementData(input = {}) {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const content = typeof input.content === "string" ? input.content : "";
  if (!title) throw fail(400, "Title is required");
  if (!content.replace(/<[^>]*>/g, "").trim())
    throw fail(400, "Content is required");

  const audience = input.audience || "all";
  if (!AUDIENCES.includes(audience)) throw fail(400, "Invalid audience");

  const startDate = new Date(input.startDate);
  const endDate = new Date(input.endDate);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()))
    throw fail(400, "Valid start and end dates are required");
  if (endDate < startDate)
    throw fail(400, "End date cannot be before the start date");

  // ── student targeting ──
  const t = input.studentTarget || {};
  if (t.mode === "levels")
    throw fail(
      400,
      "Class targeting is no longer available. Choose all students or specific students.",
    );
  let mode = TARGET_MODES.includes(t.mode) ? t.mode : "all";
  if (audience === "staff") mode = "all"; // students are not involved
  const studentTarget = { mode, levels: [], students: [] };

  if (mode === "students") {
    const ids = [
      ...new Set((Array.isArray(t.students) ? t.students : []).map(String)),
    ];
    if (!ids.length) throw fail(400, "Select at least one student");
    if (ids.length > MAX_TARGET_STUDENTS)
      throw fail(
        400,
        `Too many students selected (max ${MAX_TARGET_STUDENTS})`,
      );
    if (!ids.every(isId)) throw fail(400, "Invalid student selected");
    const found = await Student.countDocuments({
      _id: { $in: ids },
      archive: { $ne: true },
    });
    if (found !== ids.length)
      throw fail(400, "One or more selected students no longer exist");
    studentTarget.students = ids;
  }

  // ── styling: only known keys, colours must look like colours ──
  const styling = {};
  const s = input.styling || {};
  STYLE_COLOR_KEYS.forEach((k) => {
    if (typeof s[k] === "string" && COLOR_RE.test(s[k])) styling[k] = s[k];
  });
  if (typeof s.buttonText === "string" && s.buttonText.trim())
    styling.buttonText = s.buttonText.trim().slice(0, 40);

  // `seen` / `seenBy` from the client are deliberately ignored
  return {
    title,
    content,
    audience,
    studentTarget,
    startDate,
    endDate,
    styling,
  };
}

const createAnnouncement = async (announcementData) => {
  const data = await buildAnnouncementData(announcementData);
  return await new Announcement(data).save();
};

// ─────────────────────────────────────────────────────────────────────────────
// What a user is shown
// ─────────────────────────────────────────────────────────────────────────────

const getAnnouncements = async (userId, userType) => {
  if (!isId(userId)) return [];
  const now = new Date();
  const base = {
    startDate: { $lte: now },
    endDate: { $gte: now },
    seenBy: { $ne: userId },
  };

  if (userType === "staff") {
    return Announcement.find({ ...base, audience: { $in: ["all", "staff"] } })
      .select(PUBLIC_EXCLUDE)
      .sort({ createdAt: -1 })
      .lean();
  }

  if (userType === "parents") {
    const student = await Student.findById(userId)
      .select("level archive")
      .lean();
    if (!student || student.archive === true) return [];

    const targets = [
      { "studentTarget.mode": { $exists: false } }, // created before targeting
      { "studentTarget.mode": "all" },
      {
        "studentTarget.mode": "students",
        "studentTarget.students": student._id,
      },
    ];
    if (student.level)
      targets.push({
        "studentTarget.mode": "levels",
        "studentTarget.levels": student.level,
      });

    return Announcement.find({
      ...base,
      audience: { $in: ["all", "parents"] },
      $or: targets,
    })
      .select(PUBLIC_EXCLUDE)
      .sort({ createdAt: -1 })
      .lean();
  }

  return [];
};

// ─────────────────────────────────────────────────────────────────────────────
// Seen tracking
// ─────────────────────────────────────────────────────────────────────────────

const markAsSeen = async (announcementId, userId) => {
  if (!isId(announcementId) || !isId(userId))
    throw fail(400, "Invalid announcement or user");
  const announcement = await Announcement.findById(announcementId).lean();
  if (!announcement) throw fail(404, "Announcement not found");

  // Who is this really? (type comes from the database, not the request)
  const person = await resolvePerson(userId);
  if (!person) throw fail(404, "User not found");
  if (!appliesTo(announcement, person))
    throw fail(403, "This announcement is not for this user");

  // Idempotent: the first time wins, so seenAt is the first view.
  await Announcement.updateOne(
    { _id: announcementId, "seen.userId": { $ne: userId } },
    {
      $push: {
        seen: { userId, userType: person.type, seenAt: new Date() },
      },
    },
  );
  await Announcement.updateOne(
    { _id: announcementId },
    { $addToSet: { seenBy: userId } },
  );
  return { message: "Marked as seen" };
};

// ─────────────────────────────────────────────────────────────────────────────
// Admin: recipients, seen / not seen
// ─────────────────────────────────────────────────────────────────────────────

const levelLabel = (l) =>
  String(l || "")
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("-");

async function loadPeople() {
  const [students, staff] = await Promise.all([
    Student.find({ archive: { $ne: true } })
      .select("name registerNo level")
      .lean(),
    Staff.find({ isActive: { $ne: false } })
      .select("userName userId role")
      .lean(),
  ]);
  return { students, staff };
}

/** Everyone this announcement is meant for. */
function recipientsFor(a, people) {
  const out = [];
  if (a.audience === "all" || a.audience === "staff") {
    people.staff.forEach((s) =>
      out.push({
        id: String(s._id),
        userType: "staff",
        name: s.userName || "—",
        group: s.role || "",
        code: s.userId || "",
      }),
    );
  }
  if (a.audience === "all" || a.audience === "parents") {
    const t = a.studentTarget || {};
    const mode = t.mode || "all";
    const levelSet = new Set(t.levels || []);
    const idSet = new Set((t.students || []).map(String));
    people.students.forEach((s) => {
      const hit =
        mode === "all" ||
        (mode === "levels" && levelSet.has(s.level)) ||
        (mode === "students" && idSet.has(String(s._id)));
      if (hit)
        out.push({
          id: String(s._id),
          userType: "parents",
          name: s.name || "—",
          group: s.level ? levelLabel(s.level) : "",
          code: s.registerNo || "",
        });
    });
  }
  return out;
}

/** Map userId -> seenAt|null, merging the new `seen` list with legacy seenBy. */
function seenMap(a) {
  const map = new Map();
  (a.seen || []).forEach((e) => map.set(String(e.userId), e.seenAt || null));
  (a.seenBy || []).forEach((id) => {
    if (!map.has(String(id))) map.set(String(id), null);
  });
  return map;
}

const DEFAULT_TARGET = { mode: "all", levels: [], students: [] };

const getAllAnnouncementsForAdmin = async () => {
  const [announcements, people] = await Promise.all([
    Announcement.find().sort({ createdAt: -1 }).lean(),
    loadPeople(),
  ]);
  return announcements.map((a) => {
    const recipients = recipientsFor(a, people);
    const seen = seenMap(a);
    const seenCount = recipients.filter((r) => seen.has(r.id)).length;
    const { seen: _s, seenBy: _sb, ...rest } = a;
    return {
      ...rest,
      studentTarget: a.studentTarget || DEFAULT_TARGET,
      stats: {
        targeted: recipients.length,
        seen: seenCount,
        pending: recipients.length - seenCount,
      },
    };
  });
};

const getRecipients = async (announcementId) => {
  if (!isId(announcementId)) throw fail(400, "Invalid announcement");
  const a = await Announcement.findById(announcementId).lean();
  if (!a) throw fail(404, "Announcement not found");

  const people = await loadPeople();
  const recipients = recipientsFor(a, people);
  const seen = seenMap(a);
  const inAudience = new Set(recipients.map((r) => r.id));

  const rows = recipients.map((r) => ({
    ...r,
    seen: seen.has(r.id),
    seenAt: seen.get(r.id) || null,
    inAudience: true,
  }));

  // People who saw it but are no longer in the audience (archived, moved class…)
  const outsiders = [...seen.keys()].filter((id) => !inAudience.has(id));
  if (outsiders.length) {
    const [students, staff] = await Promise.all([
      Student.find({ _id: { $in: outsiders } })
        .select("name registerNo level")
        .lean(),
      Staff.find({ _id: { $in: outsiders } })
        .select("userName userId role")
        .lean(),
    ]);
    const known = new Set();
    students.forEach((s) => {
      known.add(String(s._id));
      rows.push({
        id: String(s._id),
        userType: "parents",
        name: s.name || "—",
        group: s.level ? levelLabel(s.level) : "",
        code: s.registerNo || "",
        seen: true,
        seenAt: seen.get(String(s._id)) || null,
        inAudience: false,
      });
    });
    staff.forEach((s) => {
      known.add(String(s._id));
      rows.push({
        id: String(s._id),
        userType: "staff",
        name: s.userName || "—",
        group: s.role || "",
        code: s.userId || "",
        seen: true,
        seenAt: seen.get(String(s._id)) || null,
        inAudience: false,
      });
    });
    outsiders
      .filter((id) => !known.has(id))
      .forEach((id) =>
        rows.push({
          id,
          userType: "unknown",
          name: "Removed user",
          group: "",
          code: "",
          seen: true,
          seenAt: seen.get(id) || null,
          inAudience: false,
        }),
      );
  }

  const seenCount = rows.filter((r) => r.seen && r.inAudience).length;
  return {
    announcement: {
      _id: a._id,
      title: a.title,
      audience: a.audience,
      studentTarget: a.studentTarget || DEFAULT_TARGET,
      startDate: a.startDate,
      endDate: a.endDate,
    },
    stats: {
      targeted: recipients.length,
      seen: seenCount,
      pending: recipients.length - seenCount,
    },
    recipients: rows,
  };
};

// Type-ahead for the "specific students" picker: matches name or register
// number as the admin types. Only what is needed to recognise a student.
const escapeRegex = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const searchStudents = async (query, limit = 10) => {
  const q = typeof query === "string" ? query.trim().slice(0, 60) : "";
  if (!q) return [];
  const max = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 25);
  const re = new RegExp(escapeRegex(q), "i");
  const found = await Student.find({
    archive: { $ne: true },
    $or: [{ name: re }, { registerNo: re }],
  })
    .select("name registerNo level")
    .sort({ name: 1 })
    .limit(60)
    .lean();

  // names / register numbers that START with the text come first
  const starts = new RegExp("^" + escapeRegex(q), "i");
  const rank = (s) =>
    starts.test(s.name || "") || starts.test(s.registerNo || "") ? 0 : 1;
  return found
    .map((s, i) => ({ s, i, r: rank(s) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .slice(0, max)
    .map(({ s }) => ({
      _id: s._id,
      name: s.name,
      registerNo: s.registerNo,
      level: s.level ? levelLabel(s.level) : "",
    }));
};

// Head-count shown next to "All students"
const getAudienceOptions = async () => ({
  totalStudents: await Student.countDocuments({ archive: { $ne: true } }),
});

const deleteAnnouncement = async (announcementId) => {
  if (!isId(announcementId)) throw fail(400, "Invalid announcement");
  return await Announcement.findByIdAndDelete(announcementId);
};

module.exports = {
  createAnnouncement,
  getAnnouncements,
  getAllAnnouncementsForAdmin,
  getRecipients,
  getAudienceOptions,
  searchStudents,
  markAsSeen,
  deleteAnnouncement,
};
