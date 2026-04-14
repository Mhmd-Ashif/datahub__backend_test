const {
  Question,
  PrimaryAssessment,
  SecondaryAssessment,
  VocationalAssessment,
  CustomAssessment,
  PhysioTherapyAssessment,
  SelfHelpSkillAssessment,
} = require("../models/models");
const {
  dedupeQuestionsById,
  normalizeAnswerQuestionId,
  orderQuestionDocsLikeConductDisplay,
} = require("./assessmentQuestionOrderForConsolidation");

const ASSESSMENT_MODEL_BY_TYPE = {
  primary: PrimaryAssessment,
  secondary: SecondaryAssessment,
  vocational: VocationalAssessment,
  selfhelp: SelfHelpSkillAssessment,
  custom: CustomAssessment,
};

function notArchivedFilter() {
  return { $or: [{ archieved: false }, { archieved: { $exists: false } }] };
}

function formatScalar(answer) {
  if (answer === null || answer === undefined) return "";
  if (typeof answer === "object") {
    try {
      return JSON.stringify(answer);
    } catch {
      return String(answer);
    }
  }
  return String(answer);
}

function resolveGroupName(questionDoc, groupId) {
  if (groupId == null) return "";
  const gid = String(groupId);
  const g = (questionDoc.groups || []).find((x) => String(x._id) === gid);
  return (g && g.name) || "";
}

function resolveSubgroupName(questionDoc, subGroupId) {
  if (subGroupId == null) return "";
  const sgid = String(subGroupId);
  for (const g of questionDoc.groups || []) {
    const sg = (g.subgroups || []).find((x) => String(x._id) === sgid);
    if (sg) return sg.name || "";
  }
  return "";
}

function optionColorForAnswer(questionDoc, answerValue) {
  if (!questionDoc?.options?.length || !questionDoc?.colors?.length) return "";
  const idx = questionDoc.options.indexOf(answerValue);
  if (idx >= 0 && questionDoc.colors[idx]) return questionDoc.colors[idx];
  return "";
}

function mergeAnswerColor(answerDoc, questionDoc) {
  const direct = (answerDoc && answerDoc.color) || "";
  if (direct) return direct;
  return optionColorForAnswer(questionDoc, answerDoc.answer);
}

/**
 * Readable line for non-table answers (no raw ObjectIds).
 */
function plainTextFromMatches(questionDoc, matches) {
  const simple = matches.filter((a) => !a.groupId && !a.subGroupId);
  const structured = matches.filter((a) => a.groupId || a.subGroupId);

  if (structured.length && (questionDoc.groups || []).length) {
    return structured
      .map((a) => {
        const gname = resolveGroupName(questionDoc, a.groupId);
        const sname = resolveSubgroupName(questionDoc, a.subGroupId);
        let line = formatScalar(a.answer);
        const label = [gname, sname].filter(Boolean).join(" / ");
        if (label) line = `${label}: ${line}`;
        if (a.reason) line = line ? `${line} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
        return line;
      })
      .filter(Boolean)
      .join("; ");
  }

  return simple
    .map((a) => {
      let s = formatScalar(a.answer);
      if (a.reason) s = s ? `${s} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
      return s;
    })
    .filter(Boolean)
    .join("; ");
}

function buildStructuredTablePayload(questionDoc, answerDocs) {
  const groups = questionDoc.groups || [];

  const answerMap = new Map();
  for (const a of answerDocs || []) {
    const gid = a.groupId != null ? String(a.groupId) : "";
    const sgid = a.subGroupId != null ? String(a.subGroupId) : "";
    if (!gid || !sgid) continue;
    const key = `${gid}:${sgid}`;
    const text = formatScalar(a.answer);
    const withReason = a.reason ? `${text} (Reason: ${a.reason})` : text;
    answerMap.set(key, {
      text: withReason,
      color: mergeAnswerColor(a, questionDoc),
    });
  }

  if (!groups.length) {
    return {
      displayKind: "plain",
      text: plainTextFromMatches(questionDoc, answerDocs),
      color: "",
      segments: null,
    };
  }

  const headerRow1 = [];
  const headerRow2 = [];
  const bodyRow = [];

  for (const g of groups) {
    const subs = g.subgroups || [];
    const span = Math.max(1, subs.length);
    headerRow1.push({ label: g.name || "", span });

    if (!subs.length) {
      headerRow2.push("—");
      const key = `${String(g._id)}:`;
      bodyRow.push(answerMap.get(key) || { text: "", color: "" });
      continue;
    }

    for (const sg of subs) {
      headerRow2.push(sg.name || "");
      const key = `${String(g._id)}:${String(sg._id)}`;
      bodyRow.push(answerMap.get(key) || { text: "", color: "" });
    }
  }

  return {
    displayKind: "structuredTable",
    headerRow1,
    headerRow2,
    bodyRow,
  };
}

function buildPlainCellPayload(questionDoc, matches) {
  if (!matches.length) {
    return { displayKind: "plain", text: "", color: "", segments: null };
  }

  const hasStructure = matches.some((a) => a.groupId || a.subGroupId);
  if (hasStructure && (questionDoc.groups || []).length) {
    return buildStructuredTablePayload(questionDoc, matches);
  }

  const simple = matches.filter((a) => !a.groupId && !a.subGroupId);

  if (simple.length > 1) {
    return {
      displayKind: "plain",
      text: "",
      color: "",
      segments: simple.map((a) => {
        let t = formatScalar(a.answer);
        if (a.reason) t = t ? `${t} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
        return {
          text: t,
          color: mergeAnswerColor(a, questionDoc),
        };
      }),
    };
  }

  if (simple.length === 1) {
    const a = simple[0];
    let t = formatScalar(a.answer);
    if (a.reason) t = t ? `${t} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
    return {
      displayKind: "plain",
      text: t,
      color: mergeAnswerColor(a, questionDoc),
      segments: null,
    };
  }

  const text = plainTextFromMatches(questionDoc, matches);
  return { displayKind: "plain", text, color: "", segments: null };
}

function buildCellPayload(questionDoc, matches) {
  if (!matches || !matches.length) {
    if (questionDoc.type === "structured-table" && (questionDoc.groups || []).length) {
      return buildStructuredTablePayload(questionDoc, []);
    }
    return { displayKind: "plain", text: "", color: "", segments: null };
  }

  if (questionDoc.type === "structured-table") {
    return buildStructuredTablePayload(questionDoc, matches);
  }

  const hasStructure = matches.some((a) => a.groupId || a.subGroupId);
  if (hasStructure && (questionDoc.groups || []).length) {
    return buildStructuredTablePayload(questionDoc, matches);
  }
  if (hasStructure && !(questionDoc.groups || []).length) {
    const text = matches
      .map((a) => formatScalar(a.answer))
      .filter(Boolean)
      .join("; ");
    return {
      displayKind: "plain",
      text,
      color:
        matches.length === 1 ? mergeAnswerColor(matches[0], questionDoc) : "",
      segments: null,
    };
  }

  return buildPlainCellPayload(questionDoc, matches);
}

async function loadTemplateQuestions({ module, assessmentType, customName }) {
  const archived = notArchivedFilter();

  if (module === "physio") {
    if (assessmentType === "custom") {
      if (!customName || !String(customName).trim()) {
        const err = new Error("customName is required for custom physiotherapy consolidation");
        err.status = 400;
        throw err;
      }
      return Question.find({
        branch: "physiotherapy",
        name: String(customName).trim(),
        ...archived,
      })
        .sort({ questionNo: 1, title: 1, question: 1 })
        .lean();
    }
    if (assessmentType !== "predefined") {
      const err = new Error(
        "Invalid physiotherapy assessmentType; use predefined or custom"
      );
      err.status = 400;
      throw err;
    }
    return Question.find({
      branch: "physiotherapy",
      ...archived,
    })
      .sort({ questionNo: 1, title: 1, question: 1 })
      .lean();
  }

  if (module !== "assessment") {
    const err = new Error('module must be "assessment" or "physio"');
    err.status = 400;
    throw err;
  }

  if (assessmentType === "custom") {
    if (!customName || !String(customName).trim()) {
      const err = new Error("customName is required for custom assessment consolidation");
      err.status = 400;
      throw err;
    }
    return Question.find({
      branch: "custom",
      name: String(customName).trim(),
      ...archived,
    })
      .sort({ questionNo: 1, title: 1, question: 1 })
      .lean();
  }

  const allowed = ["primary", "secondary", "vocational", "selfhelp"];
  if (!allowed.includes(assessmentType)) {
    const err = new Error(
      "Invalid assessment type; use primary, secondary, vocational, selfhelp, or custom"
    );
    err.status = 400;
    throw err;
  }

  return Question.find({
    branch: assessmentType,
    ...archived,
  })
    .sort({ questionNo: 1, title: 1, question: 1 })
    .lean();
}

function resolveModel(module, assessmentType) {
  if (module === "physio") return PhysioTherapyAssessment;
  return ASSESSMENT_MODEL_BY_TYPE[assessmentType];
}

function startOfDay(date) {
  const d = new Date(date.getTime());
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date) {
  const d = new Date(date.getTime());
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

/** Get the date portion as YYYY-MM-DD string from a Date object (UTC) */
function toDateStringUTC(date) {
  if (!date) return null;
  const d = new Date(date.getTime());
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const da = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${da}`;
}

/** Accepts YYYY-MM-DD, dd/mm/yy, dd/mm/yyyy, or ISO timestamp. */
function parseDateParam(s) {
  if (s == null || String(s).trim() === "") return null;
  const raw = String(s).trim();
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const y = parseInt(iso[1], 10);
    const m = parseInt(iso[2], 10) - 1;
    const da = parseInt(iso[3], 10);
    const dt = new Date(Date.UTC(y, m, da));
    return isNaN(dt.getTime()) ? null : dt;
  }
  const dmy = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (dmy) {
    const da = parseInt(dmy[1], 10);
    const m = parseInt(dmy[2], 10) - 1;
    let y = parseInt(dmy[3], 10);
    if (dmy[3].length === 2) y = 2000 + y;
    const dt = new Date(Date.UTC(y, m, da));
    return isNaN(dt.getTime()) ? null : dt;
  }
  const t = Date.parse(raw);
  if (!isNaN(t)) return new Date(t);
  return null;
}

function filterAssessmentsByDateRange(assessments, fromRaw, toRaw) {
  const fromD = parseDateParam(fromRaw);
  const toD = parseDateParam(toRaw);
  const hasFrom = fromRaw != null && String(fromRaw).trim() !== "";
  const hasTo = toRaw != null && String(toRaw).trim() !== "";

  if (hasFrom && !fromD) {
    const err = new Error("Invalid From date. Use dd/mm/yy or YYYY-MM-DD.");
    err.status = 400;
    throw err;
  }
  if (hasTo && !toD) {
    const err = new Error("Invalid To date. Use dd/mm/yy or YYYY-MM-DD.");
    err.status = 400;
    throw err;
  }

  const fromB = fromD ? startOfDay(fromD) : null;
  const toB = toD ? endOfDay(toD) : null;

  if (fromB && toB && fromB > toB) {
    const err = new Error("From date must be on or before To date.");
    err.status = 400;
    throw err;
  }

  if (!fromB && !toB) return assessments;

  return assessments.filter((a) => {
    const raw = a.date ?? a.createdAt;
    if (!raw) return false;
    const d = new Date(raw);
    if (isNaN(d.getTime())) return false;
    if (fromB && d < fromB) return false;
    if (toB && d > toB) return false;
    return true;
  });
}

async function buildConsolidatedReport(
  studentId,
  { module, assessmentType, customName, dateFrom, dateTo }
) {
  let questions = await loadTemplateQuestions({
    module,
    assessmentType,
    customName,
  });
  questions = dedupeQuestionsById(questions);
  if (module === "assessment") {
    questions = orderQuestionDocsLikeConductDisplay(questions, assessmentType);
  }
  const templateIdSet = new Set(questions.map((q) => q._id.toString()));

  const Model = resolveModel(module, assessmentType);
  if (!Model) {
    const err = new Error("Could not resolve assessment model");
    err.status = 400;
    throw err;
  }

  let assessments = await Model.find({ studentReference: studentId })
    .sort({ date: 1, createdAt: 1 })
    .lean();

  assessments = filterAssessmentsByDateRange(assessments, dateFrom, dateTo);

  if (assessmentType === "custom" && templateIdSet.size > 0) {
    assessments = assessments.filter((a) =>
      (a.answers || []).some((ans) =>
        templateIdSet.has(normalizeAnswerQuestionId(ans))
      )
    );
  }

  const columns = assessments.map((a) => ({
    _id: a._id,
    date: a.date,
    startDate: a.startDate,
    endDate: a.endDate,
    goal: a.goal ?? "",
    review: a.review ?? "",
  }));

  const rowsAll = questions.map((q) => {
    const qid = q._id.toString();
    const cells = assessments.map((assessment) => {
      const matches = (assessment.answers || []).filter(
        (ans) => normalizeAnswerQuestionId(ans) === qid
      );
      return buildCellPayload(q, matches);
    });
    return {
      question: {
        _id: q._id,
        title: q.title,
        question: q.question,
        type: q.type,
        questionNo: q.questionNo,
        category: q.category,
        name: q.name,
      },
      cells,
    };
  });

  /** Only questions that appear in at least one selected assessment (answer row exists). */
  const rows = rowsAll.filter((row) => {
    const qid = row.question._id.toString();
    return assessments.some((assessment) =>
      (assessment.answers || []).some(
        (ans) => normalizeAnswerQuestionId(ans) === qid
      )
    );
  });

  return {
    module,
    assessmentType,
    customName: customName ? String(customName).trim() : null,
    columns,
    rows,
  };
}

module.exports = {
  buildConsolidatedReport,
};
