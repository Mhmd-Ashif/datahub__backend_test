const StaffLeaveService = require("../services/staffLeave.service");
const Notification = require("../models/notification");

exports.createLeave = async (req, res) => {
  try {
    const leave = await StaffLeaveService.createLeave(req.body);
    await new Notification({
      for: "admin",
      content: `new ${req.body.type} request recieved from staff. Check it out!`,
    }).save();
    res.status(201).json(leave);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getLeaves = async (req, res) => {
  const leaves = await StaffLeaveService.getAllLeaves();
  res.json(leaves);
};

exports.changeStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const updated = await StaffLeaveService.updateStatus(id, status);
  res.json(updated);
};

exports.getStaffLeaveById = async (req, res) => {
  const { staffId } = req.params;
  try {
    const leave = await StaffLeaveService.getLeavesByStaffId(staffId);
    if (!leave) {
      return res.status(404).json({ message: "Leave not found" });
    }
    res.status(200).json(leave);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getLeaveData = async (req, res) => {
  try {
    // Fetch the leave data using the unified service
    const leaveData = await StaffLeaveService.getAllLeaveData();

    // Send the data back in the response
    res.status(200).json(leaveData);
  } catch (error) {
    res.status(500).json({
      message: error.message || "An error occurred while fetching leave data",
    });
  }
};
