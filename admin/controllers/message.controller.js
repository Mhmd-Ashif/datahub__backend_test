const { Student, Staff, Admin } = require("../../models/models");
const StudentMessageService = require("../services/message.service");

exports.sendMessage = async (req, res) => {
  const { studentId, fromId, fromRole, msg, seenBy } = req.body;

  try {
    const message = await StudentMessageService.sendMessage(
      studentId,
      fromId,
      fromRole,
      msg,
      seenBy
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

// exports.getMessagesForUser = async (userType, userId) => {
//   let students;

//   if (userType === "admin") {
//     students = await Student.find({}).select("name messages");
//   } else if (userType === "staff") {
//     const staff = await Staff.findById(userId).select("students");
//     if (!staff) throw new Error("Staff not found");

//     students = await Student.find({ _id: { $in: staff.students } }).select(
//       "name messages"
//     );
//   } else {
//     throw new Error("Invalid user type");
//   }

//   const response = [];
//   let totalUnreadStudents = 0;

//   // Step 1: Collect all unique staff IDs from messages
//   const staffIdSet = new Set();
//   for (const student of students) {
//     for (const msg of student.messages) {
//       if (msg.fromRole === "staff" && msg.fromId) {
//         staffIdSet.add(msg.fromId.toString());
//       }
//     }
//   }

//   // Step 2: Bulk fetch staff usernames
//   const staffList = await Staff.find({
//     _id: { $in: Array.from(staffIdSet) },
//   }).select("userName");
//   const staffMap = new Map(
//     staffList.map((s) => [s._id.toString(), s.userName])
//   );

//   // Step 3: Process each student
//   for (const student of students) {
//     const messages = student.messages || [];

//     // Sort messages by createdAt
//     messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

//     const lastMessage = messages[messages.length - 1];
//     const lastMessageDate = lastMessage?.createdAt
//       ? new Date(lastMessage.createdAt)
//       : null;

//     const isUnread =
//       lastMessage &&
//       !lastMessage.seenBy?.some((id) => id.toString() === userId.toString());

//     if (isUnread) totalUnreadStudents++;

//     // Step 4: Enhance each message with sender name
//     const enrichedMessages = messages.map((msg) => {
//       let name = "";
//       if (msg.fromRole === "admin") {
//         name = "admin";
//       } else if (msg.fromRole === "staff" && msg.fromId) {
//         name = staffMap.get(msg.fromId.toString()) || "Unknown Staff";
//       } else {
//         name = "student";
//       }

//       return {
//         ...(msg.toObject?.() || msg),
//         name,
//       };
//     });

//     response.push({
//       studentId: student._id,
//       studentName: student.name,
//       lastMessageDate: lastMessageDate
//         ? isToday(lastMessageDate)
//           ? "Today"
//           : lastMessageDate.toISOString()
//         : null,
//       isSeen: !isUnread,
//       messages: enrichedMessages,
//     });
//   }

//   // Step 5: Sort by lastMessageDate descending
//   response.sort((a, b) => {
//     const aDate =
//       a.lastMessageDate === "Today"
//         ? new Date()
//         : new Date(a.lastMessageDate || 0);
//     const bDate =
//       b.lastMessageDate === "Today"
//         ? new Date()
//         : new Date(b.lastMessageDate || 0);
//     return bDate - aDate;
//   });

//   return {
//     totalUnreadStudents,
//     students: response,
//   };
// };

// Helper
// function isToday(date) {
//   const today = new Date();
//   return (
//     date.getDate() === today.getDate() &&
//     date.getMonth() === today.getMonth() &&
//     date.getFullYear() === today.getFullYear()
//   );
// }
// exports.getMessagesForUser = async (userType, userId) => {
//   let students;

//   if (userType === "admin") {
//     students = await Student.find({}).select("name messages");
//   } else if (userType === "staff") {
//     const staff = await Staff.findById(userId).select("students");
//     if (!staff) throw new Error("Staff not found");

//     students = await Student.find({ _id: { $in: staff.students } }).select(
//       "name messages"
//     );
//   } else {
//     throw new Error("Invalid user type");
//   }

//   const response = [];
//   let totalUnreadStudents = 0;

//   // Step 1: Collect all unique fromIds (admin or staff)
//   const senderIdSet = new Set();
//   for (const student of students) {
//     for (const msg of student.messages) {
//       if (
//         (msg.fromRole === "staff" || msg.fromRole === "admin") &&
//         msg.fromId
//       ) {
//         senderIdSet.add(msg.fromId.toString());
//       }
//     }
//   }

//   // Step 2: Fetch names from Staff model
//   const staffList = await Staff.find({
//     _id: { $in: Array.from(senderIdSet) },
//   }).select("userName");
//   const staffMap = new Map(
//     staffList.map((s) => [s._id.toString(), s.userName])
//   );

//   // Step 3: Identify IDs not found in Staff and look them up in Admin model
//   const foundStaffIds = new Set(staffList.map((s) => s._id.toString()));
//   const missingFromStaff = Array.from(senderIdSet).filter(
//     (id) => !foundStaffIds.has(id)
//   );

//   const adminList = await Admin.find({ _id: { $in: missingFromStaff } }).select(
//     "userName"
//   );
//   const adminMap = new Map(
//     adminList.map((a) => [a._id.toString(), a.userName])
//   );

//   // Step 4: Merge both maps
//   const senderNameMap = new Map([...staffMap, ...adminMap]);

//   // Step 5: Process each student
//   for (const student of students) {
//     const messages = student.messages || [];

//     // Sort messages by createdAt
//     messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

//     const lastMessage = messages[messages.length - 1];
//     const lastMessageDate = lastMessage?.createdAt
//       ? new Date(lastMessage.createdAt)
//       : null;

//     const isUnread =
//       lastMessage &&
//       !lastMessage.seenBy?.some((id) => id.toString() === userId.toString());

//     if (isUnread) totalUnreadStudents++;

//     // Enhance each message with sender name
//     const enrichedMessages = messages.map((msg) => {
//       let name = "student";
//       if (msg.fromId) {
//         name =
//           senderNameMap.get(msg.fromId.toString()) || msg.fromRole || "unknown";
//       }

//       return {
//         ...(msg.toObject?.() || msg),
//         name,
//       };
//     });

//     response.push({
//       studentId: student._id,
//       studentName: student.name,
//       lastMessageDate: lastMessageDate
//         ? isToday(lastMessageDate)
//           ? "Today"
//           : lastMessageDate.toISOString()
//         : null,
//       isSeen: !isUnread,
//       messages: enrichedMessages,
//     });
//   }

//   // Step 6: Sort by lastMessageDate descending
//   response.sort((a, b) => {
//     const aDate =
//       a.lastMessageDate === "Today"
//         ? new Date()
//         : new Date(a.lastMessageDate || 0);
//     const bDate =
//       b.lastMessageDate === "Today"
//         ? new Date()
//         : new Date(b.lastMessageDate || 0);
//     return bDate - aDate;
//   });

//   return {
//     totalUnreadStudents,
//     students: response,
//   };
// };
exports.getMessagesForUser = async (userType, userId) => {
  let students;

  if (userType === "admin") {
    students = await Student.find({ archive: { $ne: true } }).select(
      "name messages"
    );
  } else if (userType === "staff") {
    const staff = await Staff.findById(userId).select("students");
    if (!staff) throw new Error("Staff not found");

    students = await Student.find({
      _id: { $in: staff.students },
      archive: { $ne: true },
    }).select("name messages");
  } else {
    throw new Error("Invalid user type");
  }

  const response = [];
  let totalUnreadStudents = 0;

  // Step 1: Collect all unique fromIds (admin or staff)
  const senderIdSet = new Set();
  for (const student of students) {
    for (const msg of student.messages) {
      if (
        (msg.fromRole === "staff" || msg.fromRole === "admin") &&
        msg.fromId
      ) {
        senderIdSet.add(msg.fromId.toString());
      }
    }
  }

  // Step 2: Fetch names from Staff model
  const staffList = await Staff.find({
    _id: { $in: Array.from(senderIdSet) },
  }).select("userName");
  const staffMap = new Map(
    staffList.map((s) => [s._id.toString(), s.userName])
  );

  // Step 3: Identify IDs not found in Staff and look them up in Admin model
  const foundStaffIds = new Set(staffList.map((s) => s._id.toString()));
  const missingFromStaff = Array.from(senderIdSet).filter(
    (id) => !foundStaffIds.has(id)
  );

  const adminList = await Admin.find({ _id: { $in: missingFromStaff } }).select(
    "userName"
  );
  const adminMap = new Map(
    adminList.map((a) => [a._id.toString(), a.userName])
  );

  // Step 4: Merge both maps
  const senderNameMap = new Map([...staffMap, ...adminMap]);

  // Step 5: Process each student
  for (const student of students) {
    const messages = student.messages || [];

    // Sort messages by createdAt
    messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    const lastMessage = messages[messages.length - 1];
    const lastMessageDate = lastMessage?.createdAt
      ? new Date(lastMessage.createdAt)
      : null;

    const isUnread =
      lastMessage &&
      !lastMessage.seenBy?.some((id) => id.toString() === userId.toString());

    if (isUnread) totalUnreadStudents++;

    // Enhance each message with sender name
    const enrichedMessages = messages.map((msg) => {
      let name = "student";
      if (msg.fromId) {
        name =
          senderNameMap.get(msg.fromId.toString()) || msg.fromRole || "unknown";
      }

      return {
        ...(msg.toObject?.() || msg),
        name,
      };
    });

    response.push({
      studentId: student._id,
      studentName: student.name,
      lastMessageDate: lastMessageDate
        ? isToday(lastMessageDate)
          ? "Today"
          : lastMessageDate.toISOString()
        : null,
      isSeen: !isUnread,
      messages: enrichedMessages,
    });
  }

  // Step 6: Sort by lastMessageDate descending
  response.sort((a, b) => {
    const aDate =
      a.lastMessageDate === "Today"
        ? new Date()
        : new Date(a.lastMessageDate || 0);
    const bDate =
      b.lastMessageDate === "Today"
        ? new Date()
        : new Date(b.lastMessageDate || 0);
    return bDate - aDate;
  });

  return {
    totalUnreadStudents,
    students: response,
  };
};

// Utility: Check if a date is today
function isToday(date) {
  const today = new Date();
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}

exports.markLastMessageSeen = async (userType, userId, studentId) => {
  const student = await Student.findById(studentId);
  if (!student) throw new Error("Student not found");

  const messages = student.messages;
  if (!messages.length) return { success: false, message: "No messages found" };

  const lastMessage = messages[messages.length - 1];

  const alreadySeen = lastMessage.seenBy.some(
    (id) => id.toString() === userId.toString()
  );

  if (!alreadySeen) {
    lastMessage.seenBy.push(userId);
    await student.save();
  }

  return { success: true };
};

exports.wasLastNonStudentMessageSeenByStudent = async (req, res) => {
  const { studentId } = req.body;

  try {
    const student = await Student.findById(studentId);
    if (!student) return res.status(404).json({ error: "Student not found" });

    const messages = student.messages || [];
    if (!messages.length) {
      return res.json({ seenByStudent: true, message: "No messages found" });
    }

    // Find last message not sent by the student
    const lastNonStudentMsg = [...messages]
      .reverse()
      .find((msg) => msg.fromRole !== "student");

    if (!lastNonStudentMsg) {
      return res.json({
        seenByStudent: true,
        message: "No external messages found",
      });
    }

    const seenByStudent = lastNonStudentMsg.seenBy?.some(
      (id) => id.toString() === studentId.toString()
    );

    return res.json({
      seenByStudent: !!seenByStudent,
      lastMessageId: lastNonStudentMsg._id,
      lastMessageFromRole: lastNonStudentMsg.fromRole,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
