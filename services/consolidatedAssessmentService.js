// const {
//   Question,
//   PrimaryAssessment,
//   SecondaryAssessment,
//   VocationalAssessment,
//   CustomAssessment,
//   PhysioTherapyAssessment,
//   SelfHelpSkillAssessment,
// } = require("../models/models");
// const {
//   dedupeQuestionsById,
//   normalizeAnswerQuestionId,
//   orderQuestionDocsLikeConductDisplay,
// } = require("./assessmentQuestionOrderForConsolidation");

// const ASSESSMENT_MODEL_BY_TYPE = {
//   primary: PrimaryAssessment,
//   secondary: SecondaryAssessment,
//   vocational: VocationalAssessment,
//   selfhelp: SelfHelpSkillAssessment,
//   custom: CustomAssessment,
// };

// function notArchivedFilter() {
//   return { $or: [{ archieved: false }, { archieved: { $exists: false } }] };
// }

// function formatScalar(answer) {
//   if (answer === null || answer === undefined) return "";
//   if (typeof answer === "object") {
//     try {
//       return JSON.stringify(answer);
//     } catch {
//       return String(answer);
//     }
//   }
//   return String(answer);
// }

// function resolveGroupName(questionDoc, groupId) {
//   if (groupId == null) return "";
//   const gid = String(groupId);
//   const g = (questionDoc.groups || []).find((x) => String(x._id) === gid);
//   return (g && g.name) || "";
// }

// function resolveSubgroupName(questionDoc, subGroupId) {
//   if (subGroupId == null) return "";
//   const sgid = String(subGroupId);
//   for (const g of questionDoc.groups || []) {
//     const sg = (g.subgroups || []).find((x) => String(x._id) === sgid);
//     if (sg) return sg.name || "";
//   }
//   return "";
// }

// function optionColorForAnswer(questionDoc, answerValue) {
//   if (!questionDoc?.options?.length || !questionDoc?.colors?.length) return "";
//   const idx = questionDoc.options.indexOf(answerValue);
//   if (idx >= 0 && questionDoc.colors[idx]) return questionDoc.colors[idx];
//   return "";
// }

// function mergeAnswerColor(answerDoc, questionDoc) {
//   const direct = (answerDoc && answerDoc.color) || "";
//   if (direct) return direct;
//   return optionColorForAnswer(questionDoc, answerDoc.answer);
// }

// /**
//  * Readable line for non-table answers (no raw ObjectIds).
//  */
// function plainTextFromMatches(questionDoc, matches) {
//   const simple = matches.filter((a) => !a.groupId && !a.subGroupId);
//   const structured = matches.filter((a) => a.groupId || a.subGroupId);

//   if (structured.length && (questionDoc.groups || []).length) {
//     return structured
//       .map((a) => {
//         const gname = resolveGroupName(questionDoc, a.groupId);
//         const sname = resolveSubgroupName(questionDoc, a.subGroupId);
//         let line = formatScalar(a.answer);
//         const label = [gname, sname].filter(Boolean).join(" / ");
//         if (label) line = `${label}: ${line}`;
//         if (a.reason) line = line ? `${line} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
//         return line;
//       })
//       .filter(Boolean)
//       .join("; ");
//   }

//   return simple
//     .map((a) => {
//       let s = formatScalar(a.answer);
//       if (a.reason) s = s ? `${s} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
//       return s;
//     })
//     .filter(Boolean)
//     .join("; ");
// }

// function buildStructuredTablePayload(questionDoc, answerDocs) {
//   const groups = questionDoc.groups || [];

//   const answerMap = new Map();
//   for (const a of answerDocs || []) {
//     const gid = a.groupId != null ? String(a.groupId) : "";
//     const sgid = a.subGroupId != null ? String(a.subGroupId) : "";
//     if (!gid || !sgid) continue;
//     const key = `${gid}:${sgid}`;
//     const text = formatScalar(a.answer);
//     const withReason = a.reason ? `${text} (Reason: ${a.reason})` : text;
//     answerMap.set(key, {
//       text: withReason,
//       color: mergeAnswerColor(a, questionDoc),
//     });
//   }

//   if (!groups.length) {
//     return {
//       displayKind: "plain",
//       text: plainTextFromMatches(questionDoc, answerDocs),
//       color: "",
//       segments: null,
//     };
//   }

//   const headerRow1 = [];
//   const headerRow2 = [];
//   const bodyRow = [];

//   for (const g of groups) {
//     const subs = g.subgroups || [];
//     const span = Math.max(1, subs.length);
//     headerRow1.push({ label: g.name || "", span });

//     if (!subs.length) {
//       headerRow2.push("—");
//       const key = `${String(g._id)}:`;
//       bodyRow.push(answerMap.get(key) || { text: "", color: "" });
//       continue;
//     }

//     for (const sg of subs) {
//       headerRow2.push(sg.name || "");
//       const key = `${String(g._id)}:${String(sg._id)}`;
//       bodyRow.push(answerMap.get(key) || { text: "", color: "" });
//     }
//   }

//   return {
//     displayKind: "structuredTable",
//     headerRow1,
//     headerRow2,
//     bodyRow,
//   };
// }

// function buildPlainCellPayload(questionDoc, matches) {
//   if (!matches.length) {
//     return { displayKind: "plain", text: "", color: "", segments: null };
//   }

//   const hasStructure = matches.some((a) => a.groupId || a.subGroupId);
//   if (hasStructure && (questionDoc.groups || []).length) {
//     return buildStructuredTablePayload(questionDoc, matches);
//   }

//   const simple = matches.filter((a) => !a.groupId && !a.subGroupId);

//   if (simple.length > 1) {
//     return {
//       displayKind: "plain",
//       text: "",
//       color: "",
//       segments: simple.map((a) => {
//         let t = formatScalar(a.answer);
//         if (a.reason) t = t ? `${t} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
//         return {
//           text: t,
//           color: mergeAnswerColor(a, questionDoc),
//         };
//       }),
//     };
//   }

//   if (simple.length === 1) {
//     const a = simple[0];
//     let t = formatScalar(a.answer);
//     if (a.reason) t = t ? `${t} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
//     return {
//       displayKind: "plain",
//       text: t,
//       color: mergeAnswerColor(a, questionDoc),
//       segments: null,
//     };
//   }

//   const text = plainTextFromMatches(questionDoc, matches);
//   return { displayKind: "plain", text, color: "", segments: null };
// }

// function buildCellPayload(questionDoc, matches) {
//   if (!matches || !matches.length) {
//     if (questionDoc.type === "structured-table" && (questionDoc.groups || []).length) {
//       return buildStructuredTablePayload(questionDoc, []);
//     }
//     return { displayKind: "plain", text: "", color: "", segments: null };
//   }

//   if (questionDoc.type === "structured-table") {
//     return buildStructuredTablePayload(questionDoc, matches);
//   }

//   const hasStructure = matches.some((a) => a.groupId || a.subGroupId);
//   if (hasStructure && (questionDoc.groups || []).length) {
//     return buildStructuredTablePayload(questionDoc, matches);
//   }
//   if (hasStructure && !(questionDoc.groups || []).length) {
//     const text = matches
//       .map((a) => formatScalar(a.answer))
//       .filter(Boolean)
//       .join("; ");
//     return {
//       displayKind: "plain",
//       text,
//       color:
//         matches.length === 1 ? mergeAnswerColor(matches[0], questionDoc) : "",
//       segments: null,
//     };
//   }

//   return buildPlainCellPayload(questionDoc, matches);
// }

// async function loadTemplateQuestions({ module, assessmentType, customName }) {
//   const archived = notArchivedFilter();

//   if (module === "physio") {
//     if (assessmentType === "custom") {
//       if (!customName || !String(customName).trim()) {
//         const err = new Error("customName is required for custom physiotherapy consolidation");
//         err.status = 400;
//         throw err;
//       }
//       return Question.find({
//         branch: "physiotherapy",
//         name: String(customName).trim(),
//         ...archived,
//       })
//         .sort({ questionNo: 1, title: 1, question: 1 })
//         .lean();
//     }
//     if (assessmentType !== "predefined") {
//       const err = new Error(
//         "Invalid physiotherapy assessmentType; use predefined or custom"
//       );
//       err.status = 400;
//       throw err;
//     }
//     return Question.find({
//       branch: "physiotherapy",
//       ...archived,
//     })
//       .sort({ questionNo: 1, title: 1, question: 1 })
//       .lean();
//   }

//   if (module !== "assessment") {
//     const err = new Error('module must be "assessment" or "physio"');
//     err.status = 400;
//     throw err;
//   }

//   if (assessmentType === "custom") {
//     if (!customName || !String(customName).trim()) {
//       const err = new Error("customName is required for custom assessment consolidation");
//       err.status = 400;
//       throw err;
//     }
//     return Question.find({
//       branch: "custom",
//       name: String(customName).trim(),
//       ...archived,
//     })
//       .sort({ questionNo: 1, title: 1, question: 1 })
//       .lean();
//   }

//   const allowed = ["primary", "secondary", "vocational", "selfhelp"];
//   if (!allowed.includes(assessmentType)) {
//     const err = new Error(
//       "Invalid assessment type; use primary, secondary, vocational, selfhelp, or custom"
//     );
//     err.status = 400;
//     throw err;
//   }

//   return Question.find({
//     branch: assessmentType,
//     ...archived,
//   })
//     .sort({ questionNo: 1, title: 1, question: 1 })
//     .lean();
// }

// function resolveModel(module, assessmentType) {
//   if (module === "physio") return PhysioTherapyAssessment;
//   return ASSESSMENT_MODEL_BY_TYPE[assessmentType];
// }

// function startOfDay(date) {
//   const d = new Date(date.getTime());
//   d.setUTCHours(0, 0, 0, 0);
//   return d;
// }

// function endOfDay(date) {
//   const d = new Date(date.getTime());
//   d.setUTCHours(23, 59, 59, 999);
//   return d;
// }

// /** Get the date portion as YYYY-MM-DD string from a Date object (UTC) */
// function toDateStringUTC(date) {
//   if (!date) return null;
//   const d = new Date(date.getTime());
//   const y = d.getUTCFullYear();
//   const m = String(d.getUTCMonth() + 1).padStart(2, "0");
//   const da = String(d.getUTCDate()).padStart(2, "0");
//   return `${y}-${m}-${da}`;
// }

// /** Accepts YYYY-MM-DD, dd/mm/yy, dd/mm/yyyy, or ISO timestamp. */
// function parseDateParam(s) {
//   if (s == null || String(s).trim() === "") return null;
//   const raw = String(s).trim();
//   const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
//   if (iso) {
//     const y = parseInt(iso[1], 10);
//     const m = parseInt(iso[2], 10) - 1;
//     const da = parseInt(iso[3], 10);
//     const dt = new Date(Date.UTC(y, m, da));
//     return isNaN(dt.getTime()) ? null : dt;
//   }
//   const dmy = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
//   if (dmy) {
//     const da = parseInt(dmy[1], 10);
//     const m = parseInt(dmy[2], 10) - 1;
//     let y = parseInt(dmy[3], 10);
//     if (dmy[3].length === 2) y = 2000 + y;
//     const dt = new Date(Date.UTC(y, m, da));
//     return isNaN(dt.getTime()) ? null : dt;
//   }
//   const t = Date.parse(raw);
//   if (!isNaN(t)) return new Date(t);
//   return null;
// }

// function filterAssessmentsByDateRange(assessments, fromRaw, toRaw) {
//   const fromD = parseDateParam(fromRaw);
//   const toD = parseDateParam(toRaw);
//   const hasFrom = fromRaw != null && String(fromRaw).trim() !== "";
//   const hasTo = toRaw != null && String(toRaw).trim() !== "";

//   if (hasFrom && !fromD) {
//     const err = new Error("Invalid From date. Use dd/mm/yy or YYYY-MM-DD.");
//     err.status = 400;
//     throw err;
//   }
//   if (hasTo && !toD) {
//     const err = new Error("Invalid To date. Use dd/mm/yy or YYYY-MM-DD.");
//     err.status = 400;
//     throw err;
//   }

//   const fromB = fromD ? startOfDay(fromD) : null;
//   const toB = toD ? endOfDay(toD) : null;

//   if (fromB && toB && fromB > toB) {
//     const err = new Error("From date must be on or before To date.");
//     err.status = 400;
//     throw err;
//   }

//   if (!fromB && !toB) return assessments;

//   return assessments.filter((a) => {
//     const raw = a.date ?? a.createdAt;
//     if (!raw) return false;
//     const d = new Date(raw);
//     if (isNaN(d.getTime())) return false;
//     if (fromB && d < fromB) return false;
//     if (toB && d > toB) return false;
//     return true;
//   });
// }

// async function buildConsolidatedReport(
//   studentId,
//   { module, assessmentType, customName, dateFrom, dateTo }
// ) {
//   let questions = await loadTemplateQuestions({
//     module,
//     assessmentType,
//     customName,
//   });
//   questions = dedupeQuestionsById(questions);
//   if (module === "assessment") {
//     questions = orderQuestionDocsLikeConductDisplay(questions, assessmentType);
//   }
//   const templateIdSet = new Set(questions.map((q) => q._id.toString()));

//   const Model = resolveModel(module, assessmentType);
//   if (!Model) {
//     const err = new Error("Could not resolve assessment model");
//     err.status = 400;
//     throw err;
//   }

//   let assessments = await Model.find({ studentReference: studentId })
//     .sort({ date: 1, createdAt: 1 })
//     .lean();

//   assessments = filterAssessmentsByDateRange(assessments, dateFrom, dateTo);

//   if (assessmentType === "custom" && templateIdSet.size > 0) {
//     assessments = assessments.filter((a) =>
//       (a.answers || []).some((ans) =>
//         templateIdSet.has(normalizeAnswerQuestionId(ans))
//       )
//     );
//   }

//   const columns = assessments.map((a) => ({
//     _id: a._id,
//     date: a.date,
//     startDate: a.startDate,
//     endDate: a.endDate,
//     goal: a.goal ?? "",
//     review: a.review ?? "",
//   }));

//   const rowsAll = questions.map((q) => {
//     const qid = q._id.toString();
//     const cells = assessments.map((assessment) => {
//       const matches = (assessment.answers || []).filter(
//         (ans) => normalizeAnswerQuestionId(ans) === qid
//       );
//       return buildCellPayload(q, matches);
//     });
//     return {
//       question: {
//         _id: q._id,
//         title: q.title,
//         question: q.question,
//         type: q.type,
//         questionNo: q.questionNo,
//         category: q.category,
//         name: q.name,
//       },
//       cells,
//     };
//   });

//   /** Only questions that appear in at least one selected assessment (answer row exists). */
//   const rows = rowsAll.filter((row) => {
//     const qid = row.question._id.toString();
//     return assessments.some((assessment) =>
//       (assessment.answers || []).some(
//         (ans) => normalizeAnswerQuestionId(ans) === qid
//       )
//     );
//   });

//   return {
//     module,
//     assessmentType,
//     customName: customName ? String(customName).trim() : null,
//     columns,
//     rows,
//   };
// }

// module.exports = {
//   buildConsolidatedReport,
// };

// VERSION - 2024-06-10 - 2

// const {
//   Question,
//   PrimaryAssessment,
//   SecondaryAssessment,
//   VocationalAssessment,
//   CustomAssessment,
//   PhysioTherapyAssessment,
//   SelfHelpSkillAssessment,
// } = require("../models/models");
// const {
//   dedupeQuestionsById,
//   normalizeAnswerQuestionId,
//   orderQuestionDocsLikeConductDisplay,
// } = require("./assessmentQuestionOrderForConsolidation");

// const ASSESSMENT_MODEL_BY_TYPE = {
//   primary: PrimaryAssessment,
//   secondary: SecondaryAssessment,
//   vocational: VocationalAssessment,
//   selfhelp: SelfHelpSkillAssessment,
//   custom: CustomAssessment,
// };

// function notArchivedFilter() {
//   return { $or: [{ archieved: false }, { archieved: { $exists: false } }] };
// }

// function formatScalar(answer) {
//   if (answer === null || answer === undefined) return "";
//   if (typeof answer === "object") {
//     try {
//       return JSON.stringify(answer);
//     } catch {
//       return String(answer);
//     }
//   }
//   return String(answer);
// }

// function resolveGroupName(questionDoc, groupId) {
//   if (groupId == null) return "";
//   const gid = String(groupId);
//   const g = (questionDoc.groups || []).find((x) => String(x._id) === gid);
//   return (g && g.name) || "";
// }

// function resolveSubgroupName(questionDoc, subGroupId) {
//   if (subGroupId == null) return "";
//   const sgid = String(subGroupId);
//   for (const g of questionDoc.groups || []) {
//     const sg = (g.subgroups || []).find((x) => String(x._id) === sgid);
//     if (sg) return sg.name || "";
//   }
//   return "";
// }

// function optionColorForAnswer(questionDoc, answerValue) {
//   if (!questionDoc?.options?.length || !questionDoc?.colors?.length) return "";
//   const idx = questionDoc.options.indexOf(answerValue);
//   if (idx >= 0 && questionDoc.colors[idx]) return questionDoc.colors[idx];
//   return "";
// }

// function mergeAnswerColor(answerDoc, questionDoc) {
//   const direct = (answerDoc && answerDoc.color) || "";
//   if (direct) return direct;
//   return optionColorForAnswer(questionDoc, answerDoc.answer);
// }

// function plainTextFromMatches(questionDoc, matches) {
//   const simple = matches.filter((a) => !a.groupId && !a.subGroupId);
//   const structured = matches.filter((a) => a.groupId || a.subGroupId);

//   if (structured.length && (questionDoc.groups || []).length) {
//     return structured
//       .map((a) => {
//         const gname = resolveGroupName(questionDoc, a.groupId);
//         const sname = resolveSubgroupName(questionDoc, a.subGroupId);
//         let line = formatScalar(a.answer);
//         const label = [gname, sname].filter(Boolean).join(" / ");
//         if (label) line = `${label}: ${line}`;
//         if (a.reason)
//           line = line
//             ? `${line} (Reason: ${a.reason})`
//             : `(Reason: ${a.reason})`;
//         return line;
//       })
//       .filter(Boolean)
//       .join("; ");
//   }

//   return simple
//     .map((a) => {
//       let s = formatScalar(a.answer);
//       if (a.reason)
//         s = s ? `${s} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
//       return s;
//     })
//     .filter(Boolean)
//     .join("; ");
// }

// function buildStructuredTablePayload(questionDoc, answerDocs) {
//   const groups = questionDoc.groups || [];

//   const answerMap = new Map();
//   for (const a of answerDocs || []) {
//     const gid = a.groupId != null ? String(a.groupId) : "";
//     const sgid = a.subGroupId != null ? String(a.subGroupId) : "";
//     if (!gid || !sgid) continue;
//     const key = `${gid}:${sgid}`;
//     const text = formatScalar(a.answer);
//     const withReason = a.reason ? `${text} (Reason: ${a.reason})` : text;
//     answerMap.set(key, {
//       text: withReason,
//       color: mergeAnswerColor(a, questionDoc),
//     });
//   }

//   if (!groups.length) {
//     return {
//       displayKind: "plain",
//       text: plainTextFromMatches(questionDoc, answerDocs),
//       color: "",
//       segments: null,
//     };
//   }

//   const headerRow1 = [];
//   const headerRow2 = [];
//   const bodyRow = [];

//   for (const g of groups) {
//     const subs = g.subgroups || [];
//     const span = Math.max(1, subs.length);
//     headerRow1.push({ label: g.name || "", span });

//     if (!subs.length) {
//       headerRow2.push("—");
//       const key = `${String(g._id)}:`;
//       bodyRow.push(answerMap.get(key) || { text: "", color: "" });
//       continue;
//     }

//     for (const sg of subs) {
//       headerRow2.push(sg.name || "");
//       const key = `${String(g._id)}:${String(sg._id)}`;
//       bodyRow.push(answerMap.get(key) || { text: "", color: "" });
//     }
//   }

//   return {
//     displayKind: "structuredTable",
//     headerRow1,
//     headerRow2,
//     bodyRow,
//   };
// }

// function buildPlainCellPayload(questionDoc, matches) {
//   if (!matches.length) {
//     return { displayKind: "plain", text: "", color: "", segments: null };
//   }

//   const hasStructure = matches.some((a) => a.groupId || a.subGroupId);
//   if (hasStructure && (questionDoc.groups || []).length) {
//     return buildStructuredTablePayload(questionDoc, matches);
//   }

//   const simple = matches.filter((a) => !a.groupId && !a.subGroupId);

//   if (simple.length > 1) {
//     return {
//       displayKind: "plain",
//       text: "",
//       color: "",
//       segments: simple.map((a) => {
//         let t = formatScalar(a.answer);
//         if (a.reason)
//           t = t ? `${t} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
//         return {
//           text: t,
//           color: mergeAnswerColor(a, questionDoc),
//         };
//       }),
//     };
//   }

//   if (simple.length === 1) {
//     const a = simple[0];
//     let t = formatScalar(a.answer);
//     if (a.reason)
//       t = t ? `${t} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
//     return {
//       displayKind: "plain",
//       text: t,
//       color: mergeAnswerColor(a, questionDoc),
//       segments: null,
//     };
//   }

//   const text = plainTextFromMatches(questionDoc, matches);
//   return { displayKind: "plain", text, color: "", segments: null };
// }

// function buildCellPayload(questionDoc, matches) {
//   if (!matches || !matches.length) {
//     if (
//       questionDoc.type === "structured-table" &&
//       (questionDoc.groups || []).length
//     ) {
//       return buildStructuredTablePayload(questionDoc, []);
//     }
//     return { displayKind: "plain", text: "", color: "", segments: null };
//   }

//   if (questionDoc.type === "structured-table") {
//     return buildStructuredTablePayload(questionDoc, matches);
//   }

//   const hasStructure = matches.some((a) => a.groupId || a.subGroupId);
//   if (hasStructure && (questionDoc.groups || []).length) {
//     return buildStructuredTablePayload(questionDoc, matches);
//   }
//   if (hasStructure && !(questionDoc.groups || []).length) {
//     const text = matches
//       .map((a) => formatScalar(a.answer))
//       .filter(Boolean)
//       .join("; ");
//     return {
//       displayKind: "plain",
//       text,
//       color:
//         matches.length === 1 ? mergeAnswerColor(matches[0], questionDoc) : "",
//       segments: null,
//     };
//   }

//   return buildPlainCellPayload(questionDoc, matches);
// }

// async function loadTemplateQuestions({ module, assessmentType, customName }) {
//   const archived = notArchivedFilter();

//   if (module === "physio") {
//     if (assessmentType === "custom") {
//       if (!customName || !String(customName).trim()) {
//         const err = new Error(
//           "customName is required for custom physiotherapy consolidation",
//         );
//         err.status = 400;
//         throw err;
//       }
//       return Question.find({
//         branch: "physiotherapy",
//         name: String(customName).trim(),
//         ...archived,
//       })
//         .sort({ questionNo: 1, title: 1, question: 1 })
//         .lean();
//     }
//     if (assessmentType !== "predefined") {
//       const err = new Error(
//         "Invalid physiotherapy assessmentType; use predefined or custom",
//       );
//       err.status = 400;
//       throw err;
//     }
//     return Question.find({ branch: "physiotherapy", ...archived })
//       .sort({ questionNo: 1, title: 1, question: 1 })
//       .lean();
//   }

//   if (module !== "assessment") {
//     const err = new Error('module must be "assessment" or "physio"');
//     err.status = 400;
//     throw err;
//   }

//   if (assessmentType === "custom") {
//     if (!customName || !String(customName).trim()) {
//       const err = new Error(
//         "customName is required for custom assessment consolidation",
//       );
//       err.status = 400;
//       throw err;
//     }
//     return Question.find({
//       branch: "custom",
//       name: String(customName).trim(),
//       ...archived,
//     })
//       .sort({ questionNo: 1, title: 1, question: 1 })
//       .lean();
//   }

//   const allowed = ["primary", "secondary", "vocational", "selfhelp"];
//   if (!allowed.includes(assessmentType)) {
//     const err = new Error(
//       "Invalid assessment type; use primary, secondary, vocational, selfhelp, or custom",
//     );
//     err.status = 400;
//     throw err;
//   }

//   // Fetch ALL questions for this branch — including archived ones —
//   // so old assessments that reference legacy question IDs still match.
//   // We use the non-archived set as the "display template" but fall back
//   // to archived docs when an assessment answer references a legacy ID.
//   return Question.find({ branch: assessmentType })
//     .sort({ questionNo: 1, title: 1, question: 1 })
//     .lean();
// }

// function resolveModel(module, assessmentType) {
//   if (module === "physio") return PhysioTherapyAssessment;
//   return ASSESSMENT_MODEL_BY_TYPE[assessmentType];
// }

// function startOfDay(date) {
//   const d = new Date(date.getTime());
//   d.setUTCHours(0, 0, 0, 0);
//   return d;
// }

// function endOfDay(date) {
//   const d = new Date(date.getTime());
//   d.setUTCHours(23, 59, 59, 999);
//   return d;
// }

// function parseDateParam(s) {
//   if (s == null || String(s).trim() === "") return null;
//   const raw = String(s).trim();
//   const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
//   if (iso) {
//     const y = parseInt(iso[1], 10);
//     const m = parseInt(iso[2], 10) - 1;
//     const da = parseInt(iso[3], 10);
//     const dt = new Date(Date.UTC(y, m, da));
//     return isNaN(dt.getTime()) ? null : dt;
//   }
//   const dmy = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
//   if (dmy) {
//     const da = parseInt(dmy[1], 10);
//     const m = parseInt(dmy[2], 10) - 1;
//     let y = parseInt(dmy[3], 10);
//     if (dmy[3].length === 2) y = 2000 + y;
//     const dt = new Date(Date.UTC(y, m, da));
//     return isNaN(dt.getTime()) ? null : dt;
//   }
//   const t = Date.parse(raw);
//   if (!isNaN(t)) return new Date(t);
//   return null;
// }

// function filterAssessmentsByDateRange(assessments, fromRaw, toRaw) {
//   const fromD = parseDateParam(fromRaw);
//   const toD = parseDateParam(toRaw);
//   const hasFrom = fromRaw != null && String(fromRaw).trim() !== "";
//   const hasTo = toRaw != null && String(toRaw).trim() !== "";

//   if (hasFrom && !fromD) {
//     const err = new Error("Invalid From date. Use dd/mm/yy or YYYY-MM-DD.");
//     err.status = 400;
//     throw err;
//   }
//   if (hasTo && !toD) {
//     const err = new Error("Invalid To date. Use dd/mm/yy or YYYY-MM-DD.");
//     err.status = 400;
//     throw err;
//   }

//   const fromB = fromD ? startOfDay(fromD) : null;
//   const toB = toD ? endOfDay(toD) : null;

//   if (fromB && toB && fromB > toB) {
//     const err = new Error("From date must be on or before To date.");
//     err.status = 400;
//     throw err;
//   }

//   if (!fromB && !toB) return assessments;

//   return assessments.filter((a) => {
//     const raw = a.date ?? a.createdAt;
//     if (!raw) return false;
//     const d = new Date(raw);
//     if (isNaN(d.getTime())) return false;
//     if (fromB && d < fromB) return false;
//     if (toB && d > toB) return false;
//     return true;
//   });
// }

// /**
//  * Collect every unique questionId referenced across all assessment answers.
//  * These are the IDs actually stored in the DB answers array.
//  */
// function collectAnswerQuestionIds(assessments) {
//   const ids = new Set();
//   for (const a of assessments) {
//     for (const ans of a.answers || []) {
//       const id = normalizeAnswerQuestionId(ans);
//       if (id) ids.add(id);
//     }
//   }
//   return ids;
// }

// async function buildConsolidatedReport(
//   studentId,
//   { module, assessmentType, customName, dateFrom, dateTo },
// ) {
//   const Model = resolveModel(module, assessmentType);
//   console.log("Resolved model:", Model && Model.modelName);
//   if (!Model) {
//     const err = new Error("Could not resolve assessment model");
//     err.status = 400;
//     throw err;
//   }

//   // Step 1: fetch assessments first so we know which question IDs are needed
//   let assessments = await Model.find({ studentReference: studentId })
//     .sort({ date: 1, createdAt: 1 })
//     .lean();

//   assessments = filterAssessmentsByDateRange(assessments, dateFrom, dateTo);

//   console.log("this is assessments ");
//   console.log(assessments);

//   // Step 2: collect every questionId referenced in the filtered assessments
//   const answerQuestionIds = collectAnswerQuestionIds(assessments);

//   console.log("this is question IDs");
//   console.log(answerQuestionIds);

//   // Step 3: load template questions (current active ones for this branch)
//   let templateQuestions = await loadTemplateQuestions({
//     module,
//     assessmentType,
//     customName,
//   });
//   templateQuestions = dedupeQuestionsById(templateQuestions);

//   const templateIdSet = new Set(templateQuestions.map((q) => String(q._id)));

//   // Step 4: find any answer questionIds that are NOT in the current template
//   //         (these are legacy/old questions whose IDs changed or were replaced)
//   const missingIds = [...answerQuestionIds].filter(
//     (id) => !templateIdSet.has(id),
//   );

//   // Step 5: fetch the missing legacy question docs directly by their IDs
//   let legacyQuestions = [];
//   if (missingIds.length > 0) {
//     legacyQuestions = await Question.find({
//       _id: { $in: missingIds },
//     }).lean();
//     console.log(
//       `[consolidation] Found ${legacyQuestions.length} legacy questions ` +
//         `(not in current template) for assessmentType=${assessmentType}`,
//     );
//   }

//   // Step 6: merge template + legacy, dedupe, then order
//   const allQuestions = dedupeQuestionsById([
//     ...templateQuestions,
//     ...legacyQuestions,
//   ]);

//   let questions = allQuestions;
//   if (module === "assessment") {
//     questions = orderQuestionDocsLikeConductDisplay(
//       allQuestions,
//       assessmentType,
//     );
//   }

//   // Step 7: for custom assessments, filter to only matching assessments
//   if (assessmentType === "custom" && templateIdSet.size > 0) {
//     assessments = assessments.filter((a) =>
//       (a.answers || []).some((ans) =>
//         templateIdSet.has(normalizeAnswerQuestionId(ans)),
//       ),
//     );
//   }

//   const columns = assessments.map((a) => ({
//     _id: a._id,
//     date: a.date,
//     startDate: a.startDate,
//     endDate: a.endDate,
//     goal: a.goal ?? "",
//     review: a.review ?? "",
//   }));

//   const rowsAll = questions.map((q) => {
//     const qid = String(q._id);
//     const cells = assessments.map((assessment) => {
//       const matches = (assessment.answers || []).filter(
//         (ans) => normalizeAnswerQuestionId(ans) === qid,
//       );
//       return buildCellPayload(q, matches);
//     });
//     return {
//       question: {
//         _id: q._id,
//         title: q.title,
//         question: q.question,
//         type: q.type,
//         questionNo: q.questionNo,
//         category: q.category,
//         name: q.name,
//       },
//       cells,
//     };
//   });

//   // Only include rows where at least one assessment has an answer for this question
//   const rows = rowsAll.filter((row) => {
//     const qid = String(row.question._id);
//     return assessments.some((assessment) =>
//       (assessment.answers || []).some(
//         (ans) => normalizeAnswerQuestionId(ans) === qid,
//       ),
//     );
//   });

//   return {
//     module,
//     assessmentType,
//     customName: customName ? String(customName).trim() : null,
//     columns,
//     rows,
//   };
// }

// module.exports = {
//   buildConsolidatedReport,
// };

// V3
// const {
//   Question,
//   PrimaryAssessment,
//   SecondaryAssessment,
//   VocationalAssessment,
//   CustomAssessment,
//   PhysioTherapyAssessment,
//   SelfHelpSkillAssessment,
// } = require("../models/models");
// const {
//   dedupeQuestionsById,
//   normalizeAnswerQuestionId,
//   orderQuestionDocsLikeConductDisplay,
// } = require("./assessmentQuestionOrderForConsolidation");

// const ASSESSMENT_MODEL_BY_TYPE = {
//   primary: PrimaryAssessment,
//   secondary: SecondaryAssessment,
//   vocational: VocationalAssessment,
//   selfhelp: SelfHelpSkillAssessment,
//   custom: CustomAssessment,
// };

// function notArchivedFilter() {
//   return { $or: [{ archieved: false }, { archieved: { $exists: false } }] };
// }

// function formatScalar(answer) {
//   if (answer === null || answer === undefined) return "";
//   if (typeof answer === "object") {
//     try {
//       return JSON.stringify(answer);
//     } catch {
//       return String(answer);
//     }
//   }
//   return String(answer);
// }

// function resolveGroupName(questionDoc, groupId) {
//   if (groupId == null) return "";
//   const gid = String(groupId);
//   const g = (questionDoc.groups || []).find((x) => String(x._id) === gid);
//   return (g && g.name) || "";
// }

// function resolveSubgroupName(questionDoc, subGroupId) {
//   if (subGroupId == null) return "";
//   const sgid = String(subGroupId);
//   for (const g of questionDoc.groups || []) {
//     const sg = (g.subgroups || []).find((x) => String(x._id) === sgid);
//     if (sg) return sg.name || "";
//   }
//   return "";
// }

// function optionColorForAnswer(questionDoc, answerValue) {
//   if (!questionDoc?.options?.length || !questionDoc?.colors?.length) return "";
//   const idx = questionDoc.options.indexOf(answerValue);
//   if (idx >= 0 && questionDoc.colors[idx]) return questionDoc.colors[idx];
//   return "";
// }

// function mergeAnswerColor(answerDoc, questionDoc) {
//   const direct = (answerDoc && answerDoc.color) || "";
//   if (direct) return direct;
//   return optionColorForAnswer(questionDoc, answerDoc.answer);
// }

// function plainTextFromMatches(questionDoc, matches) {
//   const simple = matches.filter((a) => !a.groupId && !a.subGroupId);
//   const structured = matches.filter((a) => a.groupId || a.subGroupId);

//   if (structured.length && (questionDoc.groups || []).length) {
//     return structured
//       .map((a) => {
//         const gname = resolveGroupName(questionDoc, a.groupId);
//         const sname = resolveSubgroupName(questionDoc, a.subGroupId);
//         let line = formatScalar(a.answer);
//         const label = [gname, sname].filter(Boolean).join(" / ");
//         if (label) line = `${label}: ${line}`;
//         if (a.reason)
//           line = line
//             ? `${line} (Reason: ${a.reason})`
//             : `(Reason: ${a.reason})`;
//         return line;
//       })
//       .filter(Boolean)
//       .join("; ");
//   }

//   return simple
//     .map((a) => {
//       let s = formatScalar(a.answer);
//       if (a.reason)
//         s = s ? `${s} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
//       return s;
//     })
//     .filter(Boolean)
//     .join("; ");
// }

// function buildStructuredTablePayload(questionDoc, answerDocs) {
//   const groups = questionDoc.groups || [];
//   const answerMap = new Map();

//   for (const a of answerDocs || []) {
//     const gid = a.groupId != null ? String(a.groupId) : "";
//     const sgid = a.subGroupId != null ? String(a.subGroupId) : "";
//     if (!gid || !sgid) continue;
//     const key = `${gid}:${sgid}`;
//     const text = formatScalar(a.answer);
//     const withReason = a.reason ? `${text} (Reason: ${a.reason})` : text;
//     answerMap.set(key, {
//       text: withReason,
//       color: mergeAnswerColor(a, questionDoc),
//     });
//   }

//   if (!groups.length) {
//     return {
//       displayKind: "plain",
//       text: plainTextFromMatches(questionDoc, answerDocs),
//       color: "",
//       segments: null,
//     };
//   }

//   const headerRow1 = [];
//   const headerRow2 = [];
//   const bodyRow = [];

//   for (const g of groups) {
//     const subs = g.subgroups || [];
//     const span = Math.max(1, subs.length);
//     headerRow1.push({ label: g.name || "", span });
//     if (!subs.length) {
//       headerRow2.push("—");
//       bodyRow.push(
//         answerMap.get(`${String(g._id)}:`) || { text: "", color: "" },
//       );
//       continue;
//     }
//     for (const sg of subs) {
//       headerRow2.push(sg.name || "");
//       bodyRow.push(
//         answerMap.get(`${String(g._id)}:${String(sg._id)}`) || {
//           text: "",
//           color: "",
//         },
//       );
//     }
//   }

//   return { displayKind: "structuredTable", headerRow1, headerRow2, bodyRow };
// }

// function buildPlainCellPayload(questionDoc, matches) {
//   if (!matches.length)
//     return { displayKind: "plain", text: "", color: "", segments: null };

//   const hasStructure = matches.some((a) => a.groupId || a.subGroupId);
//   if (hasStructure && (questionDoc.groups || []).length)
//     return buildStructuredTablePayload(questionDoc, matches);

//   const simple = matches.filter((a) => !a.groupId && !a.subGroupId);

//   if (simple.length > 1) {
//     return {
//       displayKind: "plain",
//       text: "",
//       color: "",
//       segments: simple.map((a) => {
//         let t = formatScalar(a.answer);
//         if (a.reason)
//           t = t ? `${t} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
//         return { text: t, color: mergeAnswerColor(a, questionDoc) };
//       }),
//     };
//   }

//   if (simple.length === 1) {
//     const a = simple[0];
//     let t = formatScalar(a.answer);
//     if (a.reason)
//       t = t ? `${t} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
//     return {
//       displayKind: "plain",
//       text: t,
//       color: mergeAnswerColor(a, questionDoc),
//       segments: null,
//     };
//   }

//   return {
//     displayKind: "plain",
//     text: plainTextFromMatches(questionDoc, matches),
//     color: "",
//     segments: null,
//   };
// }

// function buildCellPayload(questionDoc, matches) {
//   if (!matches || !matches.length) {
//     if (
//       questionDoc.type === "structured-table" &&
//       (questionDoc.groups || []).length
//     ) {
//       return buildStructuredTablePayload(questionDoc, []);
//     }
//     return { displayKind: "plain", text: "", color: "", segments: null };
//   }

//   if (questionDoc.type === "structured-table")
//     return buildStructuredTablePayload(questionDoc, matches);

//   const hasStructure = matches.some((a) => a.groupId || a.subGroupId);
//   if (hasStructure && (questionDoc.groups || []).length)
//     return buildStructuredTablePayload(questionDoc, matches);
//   if (hasStructure && !(questionDoc.groups || []).length) {
//     return {
//       displayKind: "plain",
//       text: matches
//         .map((a) => formatScalar(a.answer))
//         .filter(Boolean)
//         .join("; "),
//       color:
//         matches.length === 1 ? mergeAnswerColor(matches[0], questionDoc) : "",
//       segments: null,
//     };
//   }

//   return buildPlainCellPayload(questionDoc, matches);
// }

// async function loadTemplateQuestions({ module, assessmentType, customName }) {
//   const archived = notArchivedFilter();

//   if (module === "physio") {
//     if (assessmentType === "custom") {
//       if (!customName || !String(customName).trim()) {
//         const err = new Error(
//           "customName is required for custom physiotherapy consolidation",
//         );
//         err.status = 400;
//         throw err;
//       }
//       return Question.find({
//         branch: "physiotherapy",
//         name: String(customName).trim(),
//         ...archived,
//       })
//         .sort({ questionNo: 1, title: 1, question: 1 })
//         .lean();
//     }
//     if (assessmentType !== "predefined") {
//       const err = new Error(
//         "Invalid physiotherapy assessmentType; use predefined or custom",
//       );
//       err.status = 400;
//       throw err;
//     }
//     return Question.find({ branch: "physiotherapy", ...archived })
//       .sort({ questionNo: 1, title: 1, question: 1 })
//       .lean();
//   }

//   if (module !== "assessment") {
//     const err = new Error('module must be "assessment" or "physio"');
//     err.status = 400;
//     throw err;
//   }

//   if (assessmentType === "custom") {
//     if (!customName || !String(customName).trim()) {
//       const err = new Error(
//         "customName is required for custom assessment consolidation",
//       );
//       err.status = 400;
//       throw err;
//     }
//     return Question.find({
//       branch: "custom",
//       name: String(customName).trim(),
//       ...archived,
//     })
//       .sort({ questionNo: 1, title: 1, question: 1 })
//       .lean();
//   }

//   const allowed = ["primary", "secondary", "vocational", "selfhelp"];
//   if (!allowed.includes(assessmentType)) {
//     const err = new Error(
//       "Invalid assessment type; use primary, secondary, vocational, selfhelp, or custom",
//     );
//     err.status = 400;
//     throw err;
//   }

//   return Question.find({ branch: assessmentType, ...archived })
//     .sort({ questionNo: 1, title: 1, question: 1 })
//     .lean();
// }

// function resolveModel(module, assessmentType) {
//   if (module === "physio") return PhysioTherapyAssessment;
//   return ASSESSMENT_MODEL_BY_TYPE[assessmentType];
// }

// function startOfDay(date) {
//   const d = new Date(date.getTime());
//   d.setUTCHours(0, 0, 0, 0);
//   return d;
// }
// function endOfDay(date) {
//   const d = new Date(date.getTime());
//   d.setUTCHours(23, 59, 59, 999);
//   return d;
// }

// function parseDateParam(s) {
//   if (s == null || String(s).trim() === "") return null;
//   const raw = String(s).trim();
//   const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
//   if (iso) {
//     const dt = new Date(
//       Date.UTC(parseInt(iso[1]), parseInt(iso[2]) - 1, parseInt(iso[3])),
//     );
//     return isNaN(dt.getTime()) ? null : dt;
//   }
//   const dmy = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
//   if (dmy) {
//     let y = parseInt(dmy[3]);
//     if (dmy[3].length === 2) y = 2000 + y;
//     const dt = new Date(Date.UTC(y, parseInt(dmy[2]) - 1, parseInt(dmy[1])));
//     return isNaN(dt.getTime()) ? null : dt;
//   }
//   const t = Date.parse(raw);
//   return isNaN(t) ? null : new Date(t);
// }

// function filterAssessmentsByDateRange(assessments, fromRaw, toRaw) {
//   const fromD = parseDateParam(fromRaw);
//   const toD = parseDateParam(toRaw);
//   const hasFrom = fromRaw != null && String(fromRaw).trim() !== "";
//   const hasTo = toRaw != null && String(toRaw).trim() !== "";

//   if (hasFrom && !fromD) {
//     const e = new Error("Invalid From date. Use YYYY-MM-DD.");
//     e.status = 400;
//     throw e;
//   }
//   if (hasTo && !toD) {
//     const e = new Error("Invalid To date. Use YYYY-MM-DD.");
//     e.status = 400;
//     throw e;
//   }

//   const fromB = fromD ? startOfDay(fromD) : null;
//   const toB = toD ? endOfDay(toD) : null;

//   if (fromB && toB && fromB > toB) {
//     const e = new Error("From date must be on or before To date.");
//     e.status = 400;
//     throw e;
//   }
//   if (!fromB && !toB) return assessments;

//   return assessments.filter((a) => {
//     const raw = a.date ?? a.createdAt;
//     if (!raw) return false;
//     const d = new Date(raw);
//     if (isNaN(d.getTime())) return false;
//     if (fromB && d < fromB) return false;
//     if (toB && d > toB) return false;
//     return true;
//   });
// }

// // ─── Legacy ID remapping ─────────────────────────────────────────────────────

// /**
//  * Canonical match key: "title|||question text" both lowercased + trimmed.
//  * e.g. "house keeping skills|||slicing"
//  */
// function questionMatchKey(title, question) {
//   return (
//     String(title || "")
//       .toLowerCase()
//       .trim() +
//     "|||" +
//     String(question || "")
//       .toLowerCase()
//       .trim()
//   );
// }

// /**
//  * Build map:  "title|||question_text"  →  active question _id string
//  * Used to find the current active replacement for an old archived question.
//  */
// function buildTitleQuestionToActiveIdMap(templateQuestions) {
//   const map = new Map();
//   for (const q of templateQuestions) {
//     const key = questionMatchKey(q.title, q.question);
//     if (!map.has(key)) map.set(key, String(q._id)); // first (active) wins
//   }
//   return map;
// }

// /**
//  * For each answer ID that is missing from the active template:
//  *   1. Fetch the old question doc (archived) by its _id.
//  *   2. Try to find a matching active question via title+question text.
//  *   3. If found  → record oldId → activeId in `remap`.
//  *   4. If not found (question was fully deleted) → include old doc as-is
//  *      in `extraQuestions` so answers are not silently lost.
//  *
//  * Returns { remap: Map<oldId, activeId>, extraQuestions: QuestionDoc[] }
//  */
// async function buildLegacyIdRemap(
//   missingIds,
//   titleQuestionToActiveIdMap,
//   templateQuestions,
// ) {
//   if (!missingIds.length) return { remap: new Map(), extraQuestions: [] };

//   const oldDocs = await Question.find({ _id: { $in: missingIds } }).lean();
//   const templateById = new Map(
//     templateQuestions.map((q) => [String(q._id), q]),
//   );

//   const remap = new Map();
//   const extraQuestions = [];

//   for (const oldDoc of oldDocs) {
//     const oldId = String(oldDoc._id);
//     const key = questionMatchKey(oldDoc.title, oldDoc.question);
//     const activeId = titleQuestionToActiveIdMap.get(key);

//     if (activeId && activeId !== oldId) {
//       // Active replacement found — remap old ID to it
//       remap.set(oldId, activeId);
//       console.log(
//         `[consolidation] remap: "${oldDoc.question}" (${oldId}) → (${activeId})`,
//       );
//     } else if (!activeId && !templateById.has(oldId)) {
//       // No active replacement and not already in template — keep old doc
//       extraQuestions.push(oldDoc);
//       console.log(
//         `[consolidation] no active match for "${oldDoc.question}" (${oldId}), keeping as legacy row`,
//       );
//     }
//   }

//   return { remap, extraQuestions };
// }

// // ─── Main ────────────────────────────────────────────────────────────────────

// async function buildConsolidatedReport(
//   studentId,
//   { module, assessmentType, customName, dateFrom, dateTo },
// ) {
//   const Model = resolveModel(module, assessmentType);
//   if (!Model) {
//     const err = new Error("Could not resolve assessment model");
//     err.status = 400;
//     throw err;
//   }

//   // 1. Fetch + date-filter assessments
//   let assessments = await Model.find({ studentReference: studentId })
//     .sort({ date: 1, createdAt: 1 })
//     .lean();
//   assessments = filterAssessmentsByDateRange(assessments, dateFrom, dateTo);

//   // 2. Load current active template questions
//   let templateQuestions = await loadTemplateQuestions({
//     module,
//     assessmentType,
//     customName,
//   });
//   templateQuestions = dedupeQuestionsById(templateQuestions);
//   const templateIdSet = new Set(templateQuestions.map((q) => String(q._id)));

//   // 3. Collect answer IDs that are NOT in the active template (legacy IDs)
//   const missingIds = [];
//   const seenMissing = new Set();
//   for (const assessment of assessments) {
//     for (const ans of assessment.answers || []) {
//       const id = normalizeAnswerQuestionId(ans);
//       if (id && !templateIdSet.has(id) && !seenMissing.has(id)) {
//         seenMissing.add(id);
//         missingIds.push(id);
//       }
//     }
//   }

//   // 4. Build remap: oldId → activeId  (matched by title + question text)
//   const titleQuestionToActiveIdMap =
//     buildTitleQuestionToActiveIdMap(templateQuestions);
//   const { remap, extraQuestions } = await buildLegacyIdRemap(
//     missingIds,
//     titleQuestionToActiveIdMap,
//     templateQuestions,
//   );

//   // 5. Patch each answer with its remapped ID (stored as _remappedQuestionId,
//   //    never overwrites the original stored questionId)
//   for (const assessment of assessments) {
//     for (const ans of assessment.answers || []) {
//       const rawId = normalizeAnswerQuestionId(ans);
//       if (rawId && remap.has(rawId)) {
//         ans._remappedQuestionId = remap.get(rawId);
//       }
//     }
//   }

//   // Helper: returns the effective question ID for an answer after remapping
//   function effectiveId(ans) {
//     return ans._remappedQuestionId || normalizeAnswerQuestionId(ans);
//   }

//   // 6. Merge template + truly-deleted legacy questions, then order
//   const allQuestions = dedupeQuestionsById([
//     ...templateQuestions,
//     ...extraQuestions,
//   ]);
//   const questions =
//     module === "assessment"
//       ? orderQuestionDocsLikeConductDisplay(allQuestions, assessmentType)
//       : allQuestions;

//   // 7. For custom assessments only: drop assessments that have no answers matching the template
//   if (assessmentType === "custom" && templateIdSet.size > 0) {
//     assessments = assessments.filter((a) =>
//       (a.answers || []).some((ans) => templateIdSet.has(effectiveId(ans))),
//     );
//   }

//   // 8. Build columns
//   const columns = assessments.map((a) => ({
//     _id: a._id,
//     date: a.date,
//     startDate: a.startDate,
//     endDate: a.endDate,
//     goal: a.goal ?? "",
//     review: a.review ?? "",
//   }));

//   // 9. Build rows
//   const rowsAll = questions.map((q) => {
//     const qid = String(q._id);
//     const cells = assessments.map((assessment) => {
//       const matches = (assessment.answers || []).filter(
//         (ans) => effectiveId(ans) === qid,
//       );
//       return buildCellPayload(q, matches);
//     });
//     return {
//       question: {
//         _id: q._id,
//         title: q.title,
//         question: q.question,
//         type: q.type,
//         questionNo: q.questionNo,
//         category: q.category,
//         name: q.name,
//       },
//       cells,
//     };
//   });

//   // Only keep rows where at least one assessment has an answer
//   const rows = rowsAll.filter((row) => {
//     const qid = String(row.question._id);
//     return assessments.some((a) =>
//       (a.answers || []).some((ans) => effectiveId(ans) === qid),
//     );
//   });

//   return {
//     module,
//     assessmentType,
//     customName: customName ? String(customName).trim() : null,
//     columns,
//     rows,
//   };
// }

// module.exports = { buildConsolidatedReport };

// v4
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
        if (a.reason)
          line = line
            ? `${line} (Reason: ${a.reason})`
            : `(Reason: ${a.reason})`;
        return line;
      })
      .filter(Boolean)
      .join("; ");
  }

  return simple
    .map((a) => {
      let s = formatScalar(a.answer);
      if (a.reason)
        s = s ? `${s} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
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
      bodyRow.push(
        answerMap.get(`${String(g._id)}:`) || { text: "", color: "" },
      );
      continue;
    }
    for (const sg of subs) {
      headerRow2.push(sg.name || "");
      bodyRow.push(
        answerMap.get(`${String(g._id)}:${String(sg._id)}`) || {
          text: "",
          color: "",
        },
      );
    }
  }

  return { displayKind: "structuredTable", headerRow1, headerRow2, bodyRow };
}

function buildPlainCellPayload(questionDoc, matches) {
  if (!matches.length)
    return { displayKind: "plain", text: "", color: "", segments: null };

  const hasStructure = matches.some((a) => a.groupId || a.subGroupId);
  if (hasStructure && (questionDoc.groups || []).length)
    return buildStructuredTablePayload(questionDoc, matches);

  const simple = matches.filter((a) => !a.groupId && !a.subGroupId);

  if (simple.length > 1) {
    return {
      displayKind: "plain",
      text: "",
      color: "",
      segments: simple.map((a) => {
        let t = formatScalar(a.answer);
        if (a.reason)
          t = t ? `${t} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
        return { text: t, color: mergeAnswerColor(a, questionDoc) };
      }),
    };
  }

  if (simple.length === 1) {
    const a = simple[0];
    let t = formatScalar(a.answer);
    if (a.reason)
      t = t ? `${t} (Reason: ${a.reason})` : `(Reason: ${a.reason})`;
    return {
      displayKind: "plain",
      text: t,
      color: mergeAnswerColor(a, questionDoc),
      segments: null,
    };
  }

  return {
    displayKind: "plain",
    text: plainTextFromMatches(questionDoc, matches),
    color: "",
    segments: null,
  };
}

function buildCellPayload(questionDoc, matches) {
  if (!matches || !matches.length) {
    if (
      questionDoc.type === "structured-table" &&
      (questionDoc.groups || []).length
    ) {
      return buildStructuredTablePayload(questionDoc, []);
    }
    return { displayKind: "plain", text: "", color: "", segments: null };
  }

  if (questionDoc.type === "structured-table")
    return buildStructuredTablePayload(questionDoc, matches);

  const hasStructure = matches.some((a) => a.groupId || a.subGroupId);
  if (hasStructure && (questionDoc.groups || []).length)
    return buildStructuredTablePayload(questionDoc, matches);
  if (hasStructure && !(questionDoc.groups || []).length) {
    return {
      displayKind: "plain",
      text: matches
        .map((a) => formatScalar(a.answer))
        .filter(Boolean)
        .join("; "),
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
        const err = new Error(
          "customName is required for custom physiotherapy consolidation",
        );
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
        "Invalid physiotherapy assessmentType; use predefined or custom",
      );
      err.status = 400;
      throw err;
    }
    return Question.find({ branch: "physiotherapy", ...archived })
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
      const err = new Error(
        "customName is required for custom assessment consolidation",
      );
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
      "Invalid assessment type; use primary, secondary, vocational, selfhelp, or custom",
    );
    err.status = 400;
    throw err;
  }

  return Question.find({ branch: assessmentType, ...archived })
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

function parseDateParam(s) {
  if (s == null || String(s).trim() === "") return null;
  const raw = String(s).trim();
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const dt = new Date(
      Date.UTC(parseInt(iso[1]), parseInt(iso[2]) - 1, parseInt(iso[3])),
    );
    return isNaN(dt.getTime()) ? null : dt;
  }
  const dmy = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (dmy) {
    let y = parseInt(dmy[3]);
    if (dmy[3].length === 2) y = 2000 + y;
    const dt = new Date(Date.UTC(y, parseInt(dmy[2]) - 1, parseInt(dmy[1])));
    return isNaN(dt.getTime()) ? null : dt;
  }
  const t = Date.parse(raw);
  return isNaN(t) ? null : new Date(t);
}

function filterAssessmentsByDateRange(assessments, fromRaw, toRaw) {
  const fromD = parseDateParam(fromRaw);
  const toD = parseDateParam(toRaw);
  const hasFrom = fromRaw != null && String(fromRaw).trim() !== "";
  const hasTo = toRaw != null && String(toRaw).trim() !== "";

  if (hasFrom && !fromD) {
    const e = new Error("Invalid From date. Use YYYY-MM-DD.");
    e.status = 400;
    throw e;
  }
  if (hasTo && !toD) {
    const e = new Error("Invalid To date. Use YYYY-MM-DD.");
    e.status = 400;
    throw e;
  }

  const fromB = fromD ? startOfDay(fromD) : null;
  const toB = toD ? endOfDay(toD) : null;

  if (fromB && toB && fromB > toB) {
    const e = new Error("From date must be on or before To date.");
    e.status = 400;
    throw e;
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

// ─── Legacy ID remapping ─────────────────────────────────────────────────────

/**
 * Canonical match key: "title|||question text" both lowercased + trimmed.
 * e.g. "house keeping skills|||slicing"
 */
function questionMatchKey(title, question) {
  return (
    String(title || "")
      .toLowerCase()
      .trim() +
    "|||" +
    String(question || "")
      .toLowerCase()
      .trim()
  );
}

/**
 * Build map:  "title|||question_text"  →  active question _id string
 * Used to find the current active replacement for an old archived question.
 */
function buildTitleQuestionToActiveIdMap(templateQuestions) {
  const map = new Map();
  for (const q of templateQuestions) {
    const key = questionMatchKey(q.title, q.question);
    if (!map.has(key)) map.set(key, String(q._id)); // first (active) wins
  }
  return map;
}

/**
 * For each answer ID that is missing from the active template:
 *   1. Fetch the old question doc (archived) by its _id.
 *   2. Try to find a matching active question via title+question text.
 *   3. If found  → record oldId → activeId in `remap`.
 *   4. If not found (question was fully deleted) → include old doc as-is
 *      in `extraQuestions` so answers are not silently lost.
 *
 * Returns { remap: Map<oldId, activeId>, extraQuestions: QuestionDoc[] }
 */
async function buildLegacyIdRemap(
  missingIds,
  titleQuestionToActiveIdMap,
  templateQuestions,
) {
  if (!missingIds.length) return { remap: new Map(), extraQuestions: [] };

  const oldDocs = await Question.find({ _id: { $in: missingIds } }).lean();
  const templateById = new Map(
    templateQuestions.map((q) => [String(q._id), q]),
  );

  const remap = new Map();
  const extraQuestions = [];

  for (const oldDoc of oldDocs) {
    const oldId = String(oldDoc._id);
    const key = questionMatchKey(oldDoc.title, oldDoc.question);
    const activeId = titleQuestionToActiveIdMap.get(key);

    if (activeId && activeId !== oldId) {
      // Active replacement found — remap old ID to it
      remap.set(oldId, activeId);
      console.log(
        `[consolidation] remap: "${oldDoc.question}" (${oldId}) → (${activeId})`,
      );
    } else if (!activeId && !templateById.has(oldId)) {
      // No active replacement and not already in template — keep old doc
      extraQuestions.push(oldDoc);
      console.log(
        `[consolidation] no active match for "${oldDoc.question}" (${oldId}), keeping as legacy row`,
      );
    }
  }

  return { remap, extraQuestions };
}

// ─── Merge helpers ───────────────────────────────────────────────────────────

/**
 * Insert extra (truly-deleted legacy) questions into the template list
 * at the correct position — grouped with questions that share the same title.
 *
 * Rules:
 *   1. If the template already has questions with the same title (case-insensitive),
 *      insert the extra question immediately after the last one in that group.
 *   2. If no title match exists, append at the end (title is entirely gone).
 *
 * This prevents old questions from appearing jumbled after unrelated sections.
 */
function mergeExtraQuestionsIntoTemplate(templateQuestions, extraQuestions) {
  if (!extraQuestions.length) return dedupeQuestionsById(templateQuestions);

  const result = [...templateQuestions];

  for (const extra of extraQuestions) {
    const extraTitle = String(extra.title || "")
      .toLowerCase()
      .trim();

    // Find the index of the last question in the template with the same title
    let insertAfter = -1;
    for (let i = 0; i < result.length; i++) {
      const t = String(result[i].title || "")
        .toLowerCase()
        .trim();
      if (t === extraTitle) insertAfter = i;
    }

    if (insertAfter >= 0) {
      // Insert right after the last question of this title group
      result.splice(insertAfter + 1, 0, extra);
    } else {
      // Title not found in template — append at end
      result.push(extra);
    }
  }

  return dedupeQuestionsById(result);
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function buildConsolidatedReport(
  studentId,
  { module, assessmentType, customName, dateFrom, dateTo },
) {
  const Model = resolveModel(module, assessmentType);
  if (!Model) {
    const err = new Error("Could not resolve assessment model");
    err.status = 400;
    throw err;
  }

  // 1. Fetch + date-filter assessments
  let assessments = await Model.find({ studentReference: studentId })
    .sort({ date: 1, createdAt: 1 })
    .lean();
  assessments = filterAssessmentsByDateRange(assessments, dateFrom, dateTo);

  // 2. Load current active template questions
  let templateQuestions = await loadTemplateQuestions({
    module,
    assessmentType,
    customName,
  });
  templateQuestions = dedupeQuestionsById(templateQuestions);
  const templateIdSet = new Set(templateQuestions.map((q) => String(q._id)));

  // 3. Collect answer IDs that are NOT in the active template (legacy IDs)
  const missingIds = [];
  const seenMissing = new Set();
  for (const assessment of assessments) {
    for (const ans of assessment.answers || []) {
      const id = normalizeAnswerQuestionId(ans);
      if (id && !templateIdSet.has(id) && !seenMissing.has(id)) {
        seenMissing.add(id);
        missingIds.push(id);
      }
    }
  }

  // 4. Build remap: oldId → activeId  (matched by title + question text)
  const titleQuestionToActiveIdMap =
    buildTitleQuestionToActiveIdMap(templateQuestions);
  const { remap, extraQuestions } = await buildLegacyIdRemap(
    missingIds,
    titleQuestionToActiveIdMap,
    templateQuestions,
  );

  // 5. Patch each answer with its remapped ID (stored as _remappedQuestionId,
  //    never overwrites the original stored questionId)
  for (const assessment of assessments) {
    for (const ans of assessment.answers || []) {
      const rawId = normalizeAnswerQuestionId(ans);
      if (rawId && remap.has(rawId)) {
        ans._remappedQuestionId = remap.get(rawId);
      }
    }
  }

  // Helper: returns the effective question ID for an answer after remapping
  function effectiveId(ans) {
    return ans._remappedQuestionId || normalizeAnswerQuestionId(ans);
  }

  // 6. Merge template + truly-deleted legacy questions, then order.
  //    extraQuestions must be inserted WITHIN their matching title group,
  //    not appended at the end — otherwise old questions appear jumbled
  //    after all active questions regardless of their title.
  const allQuestions = mergeExtraQuestionsIntoTemplate(
    templateQuestions,
    extraQuestions,
  );
  const questions =
    module === "assessment"
      ? orderQuestionDocsLikeConductDisplay(allQuestions, assessmentType)
      : allQuestions;

  // 7. For custom assessments only: drop assessments that have no answers matching the template
  if (assessmentType === "custom" && templateIdSet.size > 0) {
    assessments = assessments.filter((a) =>
      (a.answers || []).some((ans) => templateIdSet.has(effectiveId(ans))),
    );
  }

  // 8. Build columns
  const columns = assessments.map((a) => ({
    _id: a._id,
    date: a.date,
    startDate: a.startDate,
    endDate: a.endDate,
    goal: a.goal ?? "",
    review: a.review ?? "",
  }));

  // 9. Build rows
  const rowsAll = questions.map((q) => {
    const qid = String(q._id);
    const cells = assessments.map((assessment) => {
      const matches = (assessment.answers || []).filter(
        (ans) => effectiveId(ans) === qid,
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

  // Only keep rows where at least one assessment has an answer
  const rows = rowsAll.filter((row) => {
    const qid = String(row.question._id);
    return assessments.some((a) =>
      (a.answers || []).some((ans) => effectiveId(ans) === qid),
    );
  });

  // Sort rows: group by title (in the order titles first appear in `questions`),
  // then by questionNo within each title group.
  // This ensures legacy/extra questions always sit with their title group
  // and never appear jumbled at the end.
  const titleOrder = [];
  const titleIndexMap = new Map();
  for (const q of questions) {
    const t = String(q.title || "")
      .toLowerCase()
      .trim();
    if (!titleIndexMap.has(t)) {
      titleIndexMap.set(t, titleOrder.length);
      titleOrder.push(t);
    }
  }

  rows.sort((a, b) => {
    const ta = String(a.question.title || "")
      .toLowerCase()
      .trim();
    const tb = String(b.question.title || "")
      .toLowerCase()
      .trim();
    const ia = titleIndexMap.has(ta) ? titleIndexMap.get(ta) : 9999;
    const ib = titleIndexMap.has(tb) ? titleIndexMap.get(tb) : 9999;
    if (ia !== ib) return ia - ib;
    return (
      (Number(a.question.questionNo) || 0) -
      (Number(b.question.questionNo) || 0)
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

module.exports = { buildConsolidatedReport };
