const StudentMessageService = require("../services/message.service");

exports.sendMessage = async (req, res) => {
  const { studentId, fromId, fromRole, msg } = req.body;

  try {
    const message = await StudentMessageService.sendMessage(
      studentId,
      fromId,
      fromRole,
      msg
    );
    res.status(201).json(message);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getMessages = async (req, res) => {
  const { studentId } = req.params;

  try {
    const messages = await StudentMessageService.getMessages(studentId);
    res.json(messages);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
