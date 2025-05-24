const StudentLeaveService = require("../services/studentLeave.service");
const Notification = require("../models/notification");

exports.createLeave = async (req, res) => {
  try {
    const leave = await StudentLeaveService.createLeave(req.body);
    await new Notification({
      for: "admin",
      content: `New leave request recieved from student. Check it out!`,
    }).save();
    res.status(201).json(leave);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getLeaves = async (req, res) => {
  const leaves = await StudentLeaveService.getAllLeaves();
  res.json(leaves);
};

exports.getStudentLeaves = async (req, res) => {
  const { studentId } = req.params;
  const leaves = await StudentLeaveService.getStudentLeaves(studentId);
  res.json(leaves);
};

exports.changeStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const updated = await StudentLeaveService.updateStatus(id, status);
  res.json(updated);
};
