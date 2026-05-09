/**
 * Mirrors `ConductAssessment.jsx` + `assessmentQuestionOrder.js` so consolidation
 * uses one master question order — never derived from assessment answers.
 */

const SELFHELP_TITLE_ORDER = [
  "eating",
  "combing",
  "wearing shoes",
  "bathing",
  "dressing",
  "brushing",
  "toileting",
  "drinking",
];

const VOCATIONAL_TITLE_ORDER = [
  "cloth folding",
  "soup making",
  "sandwich making",
  "vegetable cutting",
  "milk cover cutting",
  "time skills",
  "hand made flower making",
  "vegetable salad making",
  "paper cover making",
  "weighing and packing",
  "calendar work",
  "thattuvada making",
  "roti making",
  "money skills",
  "count and pack",
  "jewellery making",
  "house keeping activities",
  "departmental store based activities",
];

function titleOrderIndex(orderArr, title) {
  const i = orderArr.indexOf(title);
  return i === -1 ? Number.POSITIVE_INFINITY : i;
}

/** Keep first occurrence; stable master list (prevents duplicate rows if DB returns duplicates). */
function dedupeQuestionsById(questions) {
  const seen = new Set();
  const out = [];
  for (const q of questions || []) {
    if (!q || q._id == null) continue;
    const id = String(q._id);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(q);
  }
  return out;
}

/**
 * Same ordering as conduct flow for `module === "assessment"`.
 * Physio / other modules: caller should not use this (keep DB sort).
 */
function orderQuestionsLikeConductAssessment(questions, assessmentType) {
  const arr = [...questions];

  if (assessmentType === "custom") {
    arr.sort((a, b) => {
      const getNumber = (title) => {
        const match = String(title || "").match(/^(\d+)/);
        return match ? parseInt(match[1], 10) : Infinity;
      };
      return getNumber(a.title) - getNumber(b.title);
    });
    return arr;
  }

  arr.sort((a, b) => (Number(a.questionNo) || 0) - (Number(b.questionNo) || 0));

  if (assessmentType === "selfhelp") {
    arr.sort(
      (a, b) =>
        titleOrderIndex(SELFHELP_TITLE_ORDER, a.title) -
        titleOrderIndex(SELFHELP_TITLE_ORDER, b.title),
    );
  }
  if (assessmentType === "vocational") {
    arr.sort(
      (a, b) =>
        titleOrderIndex(VOCATIONAL_TITLE_ORDER, a.title) -
        titleOrderIndex(VOCATIONAL_TITLE_ORDER, b.title),
    );
  }
  return arr;
}

/** Normalize populated or raw questionId on an answer subdoc. */
function normalizeAnswerQuestionId(ans) {
  if (!ans) return "";
  const qid = ans.questionId;
  if (qid == null) return "";
  // Shape B: populated subdocument — extract the _id field
  if (typeof qid === "object" && !Buffer.isBuffer(qid) && qid._id != null) {
    return String(qid._id);
  }
  // Shape A / C: raw ObjectId or string
  return String(qid);
}

/**
 * Matches ConductAssessment.jsx DOM order:
 * - Custom: group by title, first-seen title order; within group preserve list order (groupedQuestions).
 * - Else: all non–structured-table groups first (groupedQuestions), then structured-table blocks (tableData):
 *   title → category (first-seen) → question insertion order.
 */
function buildConductDisplayQuestionIds(orderedQuestions, assessmentType) {
  const list = Array.isArray(orderedQuestions) ? orderedQuestions : [];

  if (assessmentType === "custom") {
    const titleOrder = [];
    const byTitle = Object.create(null);
    for (const q of list) {
      if (!q || q._id == null) continue;
      const t = q.title || "Untitled";
      if (!byTitle[t]) {
        byTitle[t] = [];
        titleOrder.push(t);
      }
      byTitle[t].push(q);
    }
    const out = [];
    for (const t of titleOrder) {
      for (const q of byTitle[t]) {
        out.push(String(q._id));
      }
    }
    return out;
  }

  const nonSt = list.filter((q) => q && q.type !== "structured-table");
  const st = list.filter((q) => q && q.type === "structured-table");

  const out = [];

  const titleOrderNon = [];
  const byTitleNon = Object.create(null);
  for (const q of nonSt) {
    if (!q._id) continue;
    const t = q.title || "Untitled";
    if (!byTitleNon[t]) {
      byTitleNon[t] = [];
      titleOrderNon.push(t);
    }
    byTitleNon[t].push(q);
  }
  for (const title of titleOrderNon) {
    const group = [...byTitleNon[title]].sort(
      (a, b) => (Number(a.questionNo) || 0) - (Number(b.questionNo) || 0),
    );
    for (const q of group) {
      out.push(String(q._id));
    }
  }

  const tableData = Object.create(null);
  const titleOrderSt = [];
  const categoryOrderByTitle = Object.create(null);

  for (const q of st) {
    if (!q._id) continue;
    const title = q.title || "Untitled";
    const category = q.category || "Uncategorized";
    if (!tableData[title]) {
      tableData[title] = Object.create(null);
      titleOrderSt.push(title);
      categoryOrderByTitle[title] = [];
    }
    if (!tableData[title][category]) {
      tableData[title][category] = [];
      categoryOrderByTitle[title].push(category);
    }
    tableData[title][category].push(q);
  }
  for (const title of titleOrderSt) {
    for (const category of categoryOrderByTitle[title] || []) {
      for (const q of tableData[title][category] || []) {
        out.push(String(q._id));
      }
    }
  }

  return out;
}

/** Reorder question documents to match conduct screen order (single source for consolidation rows). */
function orderQuestionDocsLikeConductDisplay(questions, assessmentType) {
  const arr = dedupeQuestionsById(questions);
  const sorted = orderQuestionsLikeConductAssessment(arr, assessmentType);
  const ids = buildConductDisplayQuestionIds(sorted, assessmentType);
  const byId = new Map(sorted.map((q) => [String(q._id), q]));
  const out = [];
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const q = byId.get(id);
    if (q) out.push(q);
  }
  return out;
}

module.exports = {
  dedupeQuestionsById,
  orderQuestionsLikeConductAssessment,
  orderQuestionDocsLikeConductDisplay,
  buildConductDisplayQuestionIds,
  normalizeAnswerQuestionId,
  SELFHELP_TITLE_ORDER,
  VOCATIONAL_TITLE_ORDER,
};
