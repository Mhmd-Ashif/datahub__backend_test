const StudentLeave = require("../models/studentLeave");

exports.createLeave = async (data) => {
  return await StudentLeave.create(data);
};

exports.getAllLeaves = async () => {
  return await StudentLeave.find().populate("studentId");
};

exports.getStudentLeaves = async (id) => {
  return await StudentLeave.find({ studentId: id });
};

exports.updateStatus = async (id, status) => {
  return await StudentLeave.findByIdAndUpdate(id, { status }, { new: true });
};
