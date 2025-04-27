const {
  Student,
  PrimaryAssessment,
  SecondaryAssessment,
  VocationalAssessment,
  CustomAssessment,
  SelfHelpSkillAssessment,
  PhysioTherapyAssessment,
  TemplateCaseRecord,
  SpeechLanguageProfile,
  HomeProgram,
} = require("../models/models"); // adjust path based on your folder structure

exports.fetchOverviewData = async (studentId) => {
  const student = await Student.findById(studentId);

  const allAssessments = (
    await Promise.all([
      PrimaryAssessment.find({ studentReference: studentId }).then((res) =>
        res.map((doc) => ({ ...doc._doc, branch: "primary" }))
      ),
      SecondaryAssessment.find({ studentReference: studentId }).then((res) =>
        res.map((doc) => ({ ...doc._doc, branch: "secondary" }))
      ),
      VocationalAssessment.find({ studentReference: studentId }).then((res) =>
        res.map((doc) => ({ ...doc._doc, branch: "vocational" }))
      ),
      CustomAssessment.find({ studentReference: studentId }).then((res) =>
        res.map((doc) => ({ ...doc._doc, branch: "custom" }))
      ),
      SelfHelpSkillAssessment.find({ studentReference: studentId }).then(
        (res) => res.map((doc) => ({ ...doc._doc, branch: "selfhelp" }))
      ),
      PhysioTherapyAssessment.find({ studentReference: studentId }).then(
        (res) => res.map((doc) => ({ ...doc._doc, branch: "physiotherapy" }))
      ),
    ])
  ).flat();

  const sortedAssessments = allAssessments.sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  const physioAss = sortedAssessments
    .filter((a) => a.branch === "physiotherapy")
    .slice(0, 2);

  const filteredAssessments = sortedAssessments.filter((a) =>
    ["primary", "secondary", "vocational", "custom", "selfhelp"].includes(
      a.branch
    )
  );
  const filteredAssessmentstwo = sortedAssessments
    .filter((a) =>
      ["primary", "secondary", "vocational", "custom", "selfhelp"].includes(
        a.branch
      )
    )
    .slice(0, 2);

  const templateCases = await TemplateCaseRecord.find({
    studentReference: studentId,
  })
    .sort({ createdAt: -1 })
    .limit(2);

  const speechLanguage = await SpeechLanguageProfile.find({
    studentReference: studentId,
  })
    .sort({ createdAt: -1 })
    .limit(2);

  const homePrograms = await HomeProgram.find({
    studentReference: studentId,
  }).sort({ createdAt: -1 });

  const specialeducation = homePrograms
    .filter((p) => p.category === "specialeducation")
    .slice(0, 2);

  const physiotherapyHome = homePrograms
    .filter((p) => p.category === "physiotherapy")
    .slice(0, 2);

  const speechHome = homePrograms
    .filter((p) => p.category === "speechlanguage")
    .slice(0, 2);

  const occupational = homePrograms
    .filter((p) => p.category === "occupational")
    .slice(0, 2);

  return {
    student,
    assessments: filteredAssessments,
    recentassessments: filteredAssessmentstwo,
    physiotherapy: physioAss,
    templateCases,
    speechLanguage,
    specialeducation,
    physiotherapyHome,
    speechHome,
    occupational,
  };
};
