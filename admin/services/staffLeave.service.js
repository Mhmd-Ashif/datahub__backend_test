const StaffLeave = require("../models/staffLeave");
const StudentLeave = require("../models/studentLeave");

exports.createLeave = async (data) => {
  return await StaffLeave.create(data);
};

exports.getAllLeaves = async () => {
  return await StaffLeave.find().populate("staffId");
};

exports.updateStatus = async (id, status) => {
  return await StaffLeave.findByIdAndUpdate(id, { status }, { new: true });
};

exports.getLeavesByStaffId = async (staffId) => {
  return await StaffLeave.find({ staffId }).populate("staffId");
};

exports.getAllLeaveData = async () => {
  try {
    // Fetch staff leaves and staff permissions with their names
    const staffLeaves = await StaffLeave.find({ type: "leave" })
      .populate("staffId", "userName")
      .lean();

    const staffPermissions = await StaffLeave.find({ type: "permission" })
      .populate("staffId", "userName")
      .lean();

    // Fetch student leaves with their names
    const studentLeaves = await StudentLeave.find()
      .populate("studentId", "name")
      .lean();

    // Return a combined object with all the data
    return {
      staffLeaves,
      staffPermissions,
      studentLeaves,
    };
  } catch (error) {
    throw new Error("Error fetching leave data");
  }
};
