const mongoose = require("mongoose");
const { Staff } = require("../../models/models");
const AccessAudit = require("../models/accessAudit");
const {
  GROUPS,
  TABS,
  isKnownTab,
  supportsEdit,
  normalizeAccess,
  accessMap,
} = require("../../utils/accessRegistry");

/**
 * Access management rules.
 *
 * The Super Admin (Admin-collection user) can change anyone's access.
 * A delegated manager (staff holding "Access Management" with edit) is held to:
 *   1. cannot change their own access;
 *   2. cannot change another access manager (only the Super Admin can);
 *   3. cannot give, change or remove "Access Management" itself;
 *   4. cannot touch a tab they do not hold themselves (frozen);
 *   5. cannot grant "edit" on a tab where they only hold "view".
 * Turning things OFF that rules 4/5 do not freeze is always allowed.
 */

const isId = (v) => mongoose.isValidObjectId(v);
const fail = (status, error, extra = {}) => ({
  ok: false,
  status,
  body: { error, message: error, ...extra },
});

const STAFF_FIELDS = "userId userName role isActive access";

// ── locks (what the *caller* may not do to *this* target) ─────────────────
function computeLocks(actor, target, current) {
  if (actor.kind === "admin") return { lockedAll: null, tabs: {} };

  let lockedAll = null;
  if (String(target._id) === actor.id) {
    lockedAll = "You can't change your own access.";
  } else if (
    current.find((e) => e.view === "accessManagement")?.canEdit === true
  ) {
    lockedAll = "Only the super admin can change another access manager.";
  }

  const mine = accessMap(actor.access);
  const tabs = {};
  for (const t of TABS) {
    if (t.key === "accessManagement") {
      tabs[t.key] = {
        frozen: "Only the super admin can give or remove Access Management.",
      };
    } else if (!mine.get(t.key)?.canView) {
      tabs[t.key] = {
        frozen: "You don't have this access yourself, so you can't change it.",
      };
    } else if (t.supportsEdit && !mine.get(t.key)?.canEdit) {
      tabs[t.key] = {
        noGrantEdit: "You can only view this, so you can't grant edit.",
      };
    }
  }
  return { lockedAll, tabs };
}

// ── request parsing ───────────────────────────────────────────────────────
function parseEntries(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return { error: "access must be a non-empty list." };
  }
  if (entries.length > TABS.length) {
    return { error: "access has too many entries." };
  }
  const map = new Map();
  for (const e of entries) {
    if (!e || typeof e !== "object" || typeof e.view !== "string") {
      return { error: "Each access entry needs a 'view'." };
    }
    if (!isKnownTab(e.view)) return { error: `Unknown tab: ${e.view}` };
    if (map.has(e.view)) return { error: `Duplicate tab: ${e.view}` };
    for (const f of ["canView", "canEdit"]) {
      if (e[f] !== undefined && typeof e[f] !== "boolean") {
        return { error: `${f} for ${e.view} must be true or false.` };
      }
    }
    if (e.canEdit === true && !supportsEdit(e.view)) {
      return { error: `${e.view} has no separate edit permission.` };
    }
    if (e.canEdit === true && e.canView === false) {
      return { error: `${e.view}: edit needs view to be on.` };
    }
    map.set(e.view, { canView: e.canView, canEdit: e.canEdit });
  }
  return { map };
}

function applyRequest(current, requested) {
  return current.map((c) => {
    const r = requested.get(c.view);
    if (!r) return { ...c };
    const canView = r.canView === undefined ? c.canView : r.canView;
    const wantEdit = r.canEdit === undefined ? c.canEdit : r.canEdit;
    return {
      view: c.view,
      canView,
      // edit only exists where it is meaningful and view is on
      canEdit: canView && supportsEdit(c.view) && wantEdit,
    };
  });
}

function diffAccess(before, after) {
  const prev = accessMap(before);
  const changes = [];
  for (const a of after) {
    const b = prev.get(a.view);
    for (const field of ["canView", "canEdit"]) {
      if (!!b?.[field] !== a[field]) {
        changes.push({ view: a.view, field, from: !!b?.[field], to: a[field] });
      }
    }
  }
  return changes;
}

function violations(changes, locks) {
  const out = [];
  for (const c of changes) {
    const l = locks.tabs[c.view];
    if (!l) continue;
    if (l.frozen) out.push({ ...c, reason: l.frozen });
    else if (l.noGrantEdit && c.field === "canEdit" && c.to === true) {
      out.push({ ...c, reason: l.noGrantEdit });
    }
  }
  return out;
}

// ── shaping responses ─────────────────────────────────────────────────────
const summarise = (access) => {
  const byGroup = {};
  for (const g of GROUPS) byGroup[g.id] = { granted: 0, total: 0 };
  const grp = new Map(TABS.map((t) => [t.key, t.group]));
  for (const e of access) {
    const g = byGroup[grp.get(e.view)];
    g.total += 1;
    if (e.canView) g.granted += 1;
  }
  return byGroup;
};

function shapeStaff(doc, actor, lastChange) {
  const access = normalizeAccess(doc.access);
  const locks = computeLocks(actor, doc, access);
  return {
    _id: String(doc._id),
    userId: doc.userId,
    userName: doc.userName,
    role: doc.role,
    isActive: doc.isActive !== false,
    access,
    summary: summarise(access),
    isAccessManager: access.some(
      (e) => e.view === "accessManagement" && e.canEdit,
    ),
    locks,
    lastChange: lastChange || null,
  };
}

const shapeAudit = (r) => ({
  at: r.createdAt,
  by: r.changedBy?.name || "Unknown",
  byKind: r.changedBy?.kind,
  changes: r.changes || [],
});

async function recentHistory(staffId, limit = 10) {
  const rows = await AccessAudit.find({ staffId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  return rows.map(shapeAudit);
}

// ── public API ────────────────────────────────────────────────────────────
function me(actor) {
  const mine = accessMap(actor.access);
  return {
    kind: actor.kind,
    isSuperAdmin: actor.kind === "admin",
    access: actor.access,
    canViewAccessManagement: !!mine.get("accessManagement")?.canView,
    canManageAccess: !!mine.get("accessManagement")?.canEdit,
  };
}

async function listStaff(actor) {
  const docs = await Staff.find()
    .select(STAFF_FIELDS)
    .sort({ userName: 1 })
    .lean();

  // Most recent change per staff member: one indexed lookup each (a school has
  // tens of staff, and this avoids relying on engine-specific aggregation).
  const latest = await Promise.all(
    docs.map((d) =>
      AccessAudit.findOne({ staffId: d._id })
        .sort({ createdAt: -1 })
        .select("createdAt changedBy.name")
        .lean(),
    ),
  );

  return docs.map((d, i) => {
    const l = latest[i];
    return shapeStaff(
      d,
      actor,
      l ? { at: l.createdAt, by: l.changedBy?.name || "Unknown" } : null,
    );
  });
}

async function getStaff(actor, staffId) {
  if (!isId(staffId)) return fail(400, "Invalid staff id.");
  const doc = await Staff.findById(staffId).select(STAFF_FIELDS).lean();
  if (!doc) return fail(404, "Staff member not found.");
  const history = await recentHistory(doc._id);
  return {
    ok: true,
    status: 200,
    body: {
      staff: shapeStaff(doc, actor, history[0] || null),
      history,
      actor: me(actor),
    },
  };
}

async function updateStaffAccess({ actor, staffId, entries }) {
  if (!isId(staffId)) return fail(400, "Invalid staff id.");
  const parsed = parseEntries(entries);
  if (parsed.error) return fail(400, parsed.error);

  const doc = await Staff.findById(staffId).select(STAFF_FIELDS).lean();
  if (!doc) return fail(404, "Staff member not found.");

  const current = normalizeAccess(doc.access);
  const locks = computeLocks(actor, doc, current);
  if (locks.lockedAll) return fail(403, locks.lockedAll);

  const next = applyRequest(current, parsed.map);
  const changes = diffAccess(current, next);
  const blocked = violations(changes, locks);
  if (blocked.length) {
    return fail(403, blocked[0].reason, { blocked });
  }

  if (changes.length) {
    await Staff.updateOne({ _id: doc._id }, { $set: { access: next } });
    await AccessAudit.create({
      staffId: doc._id,
      staffName: doc.userName,
      changedBy: { id: actor.id, kind: actor.kind, name: actor.name },
      changes,
    });
  }

  const fresh = await getStaff(actor, staffId);
  fresh.body.changed = changes.length;
  return fresh;
}

module.exports = {
  me,
  listStaff,
  getStaff,
  updateStaffAccess,
  // exposed for tests
  computeLocks,
  parseEntries,
  applyRequest,
  diffAccess,
};
