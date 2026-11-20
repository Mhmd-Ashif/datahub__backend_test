const { Admin, Staff, Student } = require("../models/models");
const bcrypt = require("bcrypt");
const StudentMaster = require("../admin/models/studentMaster");

async function createAdmin(data) {
  const salt = await bcrypt.genSalt(5);
  data.password = await bcrypt.hash(data.password, salt);
  data["pinnedStudents"] = [];
  console.log(data);
  try {
    const admin = new Admin(data);
    return await admin.save();
  } catch (err) {
    console.log(err);
  }
}

// Access is only ever changed through the guarded access routes
// (/api/access and PUT /api/admin/admin/staff/access). Stripping it here stops
// the generic create/update calls being used to bypass those rules, and stops a
// stale copy of the access list in an edit form overwriting a newer change.
function withoutAccess(data) {
  const { access, ...rest } = data || {};
  return rest;
}

async function createStaff(data) {
  data = withoutAccess(data);
  console.log(data);
  const salt = await bcrypt.genSalt(5);
  data.password = await bcrypt.hash(data.password, salt);

  const staff = new Staff(data);
  return await staff.save();
}

async function updateStaff(staffId, data) {
  data = withoutAccess(data);
  if (data.password) {
    const salt = await bcrypt.genSalt(5);
    data.password = await bcrypt.hash(data.password, salt);
  }

  return await Staff.findByIdAndUpdate(staffId, data, { new: true });
}

async function deleteStaff(staffId) {
  return await Staff.findByIdAndDelete(staffId);
}

async function getStaffs() {
  return await Staff.find().populate({
    path: "students",
    select: "_id registerNo name level archive",
  });
}

async function getStudents() {
  return await Student.find({ archive: false }).select(
    "_id registerNo name level",
  );
}

async function getStudentById(id) {
  console.log(id);
  return await StudentMaster.findOne({ studentId: id }).select(
    "_id registerNo name level fathersName mothersName",
  );
}

async function addStudents(staffId, studentId) {
  return await Staff.findByIdAndUpdate(
    { _id: staffId },
    { $push: { students: studentId } },
    { new: true },
  );
}

async function removeStudents(staffId, studentId) {
  return await Staff.findByIdAndUpdate(
    { _id: staffId },
    { $pull: { students: studentId } },
    { new: true },
  );
}

async function editAccess(staffId, data) {
  return await Staff.findByIdAndUpdate(
    { _id: staffId },
    { $set: { access: data } },
    { new: true },
  );
}

const getAllUsernames = async () => {
  try {
    // Fetch usernames from both collections
    const adminUsernames = await Admin.find({}, "userName");
    const staffUsernames = await Staff.find({}, "userName");

    // Combine and format the output
    // const allUsernames = [
    //   ...adminUsernames.map((admin) => admin.userName),
    //   ...staffUsernames.map((staff) => staff.userName),
    // ];
    const allUsernames = [
      ...adminUsernames.map((admin) => ({
        _id: admin._id,
        userName: admin.userName,
      })),
      ...staffUsernames.map((staff) => ({
        _id: staff._id,
        userName: staff.userName,
      })),
    ];

    return allUsernames;
  } catch (error) {
    throw new Error("Error fetching usernames: " + error.message);
  }
};

module.exports = {
  createAdmin,
  createStaff,
  updateStaff,
  deleteStaff,
  getStaffs,
  getStudents,
  addStudents,
  removeStudents,
  editAccess,
  getAllUsernames,
  getStudentById,
};
