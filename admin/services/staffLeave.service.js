const StaffLeave = require("../models/staffLeave");
const StudentLeave = require("../models/studentLeave");
const AdminLeave = require("../models/adminLeave");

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

// exports.getAllLeaveData = async () => {
//   try {
//     const staffLeaves = await StaffLeave.find({ type: "leave" })
//       .populate("staffId", "userName")
//       .lean();

//     const staffPermissions = await StaffLeave.find({ type: "permission" })
//       .populate("staffId", "userName")
//       .lean();

//     // Fetch admin leaves (leave type only)
//     const adminLeaves = await AdminLeave.find({ type: "leave" })
//       .populate("submittedBy", "userName name")
//       .lean();

//     // Fetch admin permissions
//     const adminPermissions = await AdminLeave.find({ type: "permission" })
//       .populate("submittedBy", "userName name")
//       .lean();

//     // Normalize admin leave shape to match staffLeave shape for the frontend
//     const normalizedAdminLeaves = adminLeaves.map((l) => ({
//       ...l,
//       staffId: {
//         _id: l.submittedBy?._id,
//         userName: l.submittedBy?.userName || l.submittedBy?.name || l.role,
//       },
//       _isAdminLeave: true,
//     }));

//     const normalizedAdminPermissions = adminPermissions.map((l) => ({
//       ...l,
//       staffId: {
//         _id: l.submittedBy?._id,
//         userName: l.submittedBy?.userName || l.submittedBy?.name || l.role,
//       },
//       _isAdminLeave: true,
//     }));

//     const studentLeaves = await StudentLeave.find()
//       .populate("studentId", "name")
//       .lean();

//     return {
//       staffLeaves: [...staffLeaves, ...normalizedAdminLeaves],
//       staffPermissions: [...staffPermissions, ...normalizedAdminPermissions],
//       studentLeaves,
//     };
//   } catch (error) {
//     throw new Error("Error fetching leave data");
//   }
// };
exports.getAllLeaveData = async () => {
  try {
    const staffLeaves = await StaffLeave.find({ type: "leave" })
      .populate("staffId", "userName")
      .lean();

    const staffPermissions = await StaffLeave.find({ type: "permission" })
      .populate("staffId", "userName")
      .lean();

    const adminLeaves = await AdminLeave.find({ type: "leave" })
      .populate("submittedBy", "userName name")
      .lean();

    const adminPermissions = await AdminLeave.find({ type: "permission" })
      .populate("submittedBy", "userName name")
      .lean();

    const normalizedAdminLeaves = adminLeaves.map((l) => ({
      ...l,
      staffId: {
        _id: l.submittedBy?._id,
        userName: l.submittedBy?.userName || l.submittedBy?.name || l.role,
      },
      _isAdminLeave: true,
    }));

    const normalizedAdminPermissions = adminPermissions.map((l) => ({
      ...l,
      staffId: {
        _id: l.submittedBy?._id,
        userName: l.submittedBy?.userName || l.submittedBy?.name || l.role,
      },
      _isAdminLeave: true,
    }));

    const studentLeaves = await StudentLeave.find()
      .populate("studentId", "name")
      .lean();

    // Sort helper (Latest Created Date + Time first)
    const sortByCreatedAt = (arr) =>
      arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
      staffLeaves: sortByCreatedAt([...staffLeaves, ...normalizedAdminLeaves]),
      staffPermissions: sortByCreatedAt([
        ...staffPermissions,
        ...normalizedAdminPermissions,
      ]),
      studentLeaves: sortByCreatedAt(studentLeaves),
    };
  } catch (error) {
    throw new Error("Error fetching leave data");
  }
};
