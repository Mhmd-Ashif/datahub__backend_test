const StudentLeave = require("../models/studentLeave");
const StaffLeave = require("../models/staffLeave");
const AdminLeave = require("../models/adminLeave");

exports.bulkDeleteLeaves = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: "No IDs provided" });
    }

    await StaffLeave.deleteMany({ _id: { $in: ids } });
    await StudentLeave.deleteMany({ _id: { $in: ids } });
    await AdminLeave.deleteMany({ _id: { $in: ids } });

    res.json({ message: "Deleted successfully" });
  } catch (error) {
    console.error("Bulk delete error:", error);
    res.status(500).json({ message: "Server error during bulk delete" });
  }
};
