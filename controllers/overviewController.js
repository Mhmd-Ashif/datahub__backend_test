const studentOverviewService = require("../services/overviewService");

exports.getStudentOverview = async (req, res) => {
  try {
    const { studentId } = req.params;
    const overviewData = await studentOverviewService.fetchOverviewData(
      studentId
    );
    res.status(200).json({ success: true, data: overviewData });
  } catch (err) {
    console.error("Error fetching student overview:", err);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
