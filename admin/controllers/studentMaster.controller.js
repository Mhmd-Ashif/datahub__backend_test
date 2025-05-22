const { Student } = require("../../models/models");
const StudentMaster = require("../models/studentMaster");
const crypto = require("crypto");

// Utility to get next registerNo
const getNextRegisterNo = async () => {
  const lastStudent = await StudentMaster.findOne().sort({ registerNo: -1 });
  let next = lastStudent ? parseInt(lastStudent.registerNo) + 1 : 1;
  return next.toString().padStart(4, "0");
};

const SECRET_KEY = "webgi215.official@gmail.com";

function encrypt(text, password) {
  text = text.toString();
  password = password.toString();

  const key = crypto.createHash("sha256").update(password).digest();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);

  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");

  return iv.toString("hex") + ":" + encrypted;
}

// CREATE new StudentMaster
exports.createStudentMaster = async (req, res) => {
  try {
    const {
      name,
      sex,
      dob,
      dataOfJoining,
      fathersName,
      mothersName,
      city,
      pinCode,
      mobileNo1,
      mobileNo2,
      bloodGroup,
      address,
      email,
      typeOfDisabilityInBook,
      percentOfDisability,
      pdBookNo,
      bankAccountNo,
      bankAndBranch,
      smartCardNo,
      aadharNo,
      udidNo,
    } = req.body;

    const encryptedPassword = encrypt(mobileNo1, SECRET_KEY);

    // 1. Create actual student
    const newStudent = await Student.create({
      name,
      registerNo: "temp", // placeholder, will update later
      password: encryptedPassword,
      phone: mobileNo1,
      gender: sex.toLowerCase(),
      archive: "false",
    });

    // 2. Generate next register number
    const registerNo = await getNextRegisterNo();

    // 3. Create StudentMaster
    const studentMaster = await StudentMaster.create({
      registerNo,
      name,
      sex,
      dob,
      dataOfJoining,
      fathersName,
      mothersName,
      city,
      pinCode,
      mobileNo1,
      mobileNo2,
      bloodGroup,
      address,
      email,
      typeOfDisabilityInBook,
      percentOfDisability,
      pdBookNo,
      bankAccountNo,
      bankAndBranch,
      smartCardNo,
      aadharNo,
      udidNo,
      isActive: "True",
      studentId: newStudent._id.toString(),
    });

    // 4. Update student with correct registerNo
    newStudent.registerNo = registerNo;
    await newStudent.save();

    res.status(201).json(studentMaster);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// MARK AS EXIT
exports.markStudentAsExit = async (req, res) => {
  try {
    const { id } = req.params;
    const { dateOfExit } = req.body;

    const student = await StudentMaster.findByIdAndUpdate(
      id,
      { dateOfExit, isActive: "False" },
      { new: true }
    );

    if (!student) return res.status(404).json({ message: "Student not found" });

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE StudentMaster
exports.deleteStudentMaster = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await StudentMaster.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Student not found" });

    res.json({ message: "Student deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET ALL
exports.getAllStudentMasters = async (req, res) => {
  console.log("Fetching all student masters");
  try {
    const students = await StudentMaster.find().sort({ registerNo: 1 });
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET ONE
exports.getStudentMaster = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await StudentMaster.findById(id);
    if (!student) return res.status(404).json({ message: "Student not found" });

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.editStudentMaster = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const updatedStudent = await StudentMaster.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedStudent) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.status(200).json(updatedStudent);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateStudentFeeAmount = async (req, res) => {
  try {
    const { id } = req.params;
    const { feeAmount } = req.body;

    if (feeAmount === undefined) {
      return res.status(400).json({ message: "feeAmount is required" });
    }

    const updatedStudent = await StudentMaster.findByIdAndUpdate(
      id,
      { feeAmount },
      { new: true, runValidators: true }
    );

    if (!updatedStudent) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.status(200).json(updatedStudent);
  } catch (error) {
    console.error("Fee update error:", error);
    res.status(500).json({ message: "Failed to update fee amount" });
  }
};
