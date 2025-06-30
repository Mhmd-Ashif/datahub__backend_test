const { Student } = require("../../models/models");

exports.sendMessage = async (studentId, fromId, fromRole, msg, seenBy) => {
  const student = await Student.findById(studentId);
  if (!student) throw new Error("Student not found");

  student.messages.push({
    fromId,
    fromRole,
    msg,
    seenBy,
  });

  await student.save();
  return student.messages[student.messages.length - 1];
};

exports.getMessages = async (studentId) => {
  const student = await Student.findById(studentId).select("messages");
  if (!student) throw new Error("Student not found");

  return student.messages;
};
