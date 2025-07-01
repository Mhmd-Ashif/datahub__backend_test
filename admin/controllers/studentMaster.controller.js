const { Student } = require("../../models/models");
const StudentMaster = require("../models/studentMaster");
const crypto = require("crypto");
const StudentService = require("../../services/studentService");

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

exports.createStudentMaster = async (req, res) => {
  const studentData = req.body ? req.body : req;
  console.log(studentData);

  try {
    const studentData = req.body ? req.body : req;

    const encryptedPassword = encrypt(studentData.mobileNo1, SECRET_KEY);

    // 1. Create actual student
    const newStudent = await Student.create({
      name: studentData.name,
      registerNo: "temp", // placeholder, will update later
      password: encryptedPassword,
      phone: Number(studentData.mobileNo1),
      gender: studentData.sex ? studentData.sex.toLowerCase() : undefined,
      archive: "false",
      profilePic: studentData.photoUrl || "",
    });

    // 2. Generate next register number
    const registerNo = await getNextRegisterNo();

    // 3. Create StudentMaster with mapped fields
    const studentMasterData = {
      registerNo,
      name: studentData.name || null,
      sex: studentData.sex || null,
      dob: studentData.dob || null,
      dataOfJoining: studentData.dataOfJoining || new Date().toISOString(),
      fathersName: studentData.fathersName || null,
      mothersName: studentData.mothersName || null,
      city: studentData.city || null,
      pinCode: studentData.pinCode || null,
      mobileNo1: studentData.mobileNo1 || null,
      mobileNo2: studentData.mobileNo2 || null,
      bloodGroup: studentData.bloodGroup || null,
      address: studentData.address || null,
      email: studentData.email || null,
      typeOfDisabilityInBook: studentData.typeOfDisabilityInBook || null,
      percentOfDisability: studentData.percentOfDisability || null,
      pdBookNo: studentData.pdBookNo || null,
      bankAccountNo: studentData.bankAccountNo || null,
      bankAndBranch: studentData.bankAndBranch || null,
      smartCardNo: studentData.smartCardNo || null,
      aadharNo: studentData.aadharNo || null,
      udidNo: studentData.udidNo || null,
      isActive: "True",
      studentId: newStudent._id.toString(),
      // New fields
      rationCardNo: studentData.rationCardNo || null,
      tncmhisNo: studentData.tncmhisNo || null,
      disabilityGrantRegNo: studentData.disabilityGrantRegNo || null,
      udidValidityTill: studentData.udidValidityTill || null,
      bankBranch: studentData.bankBranch || null,
      motherTongue: studentData.motherTongue || null,
      caste: studentData.caste || null,
      otherCaste: studentData.otherCaste || null,
      fathersOccupation: studentData.fathersOccupation || null,
      whatsappNumberPreference: studentData.whatsappNumberPreference || null,
      emergencyContactNumber: studentData.emergencyContactNumber || null,
      medicinesInUse: studentData.medicinesInUse || null,
      previousSchools: studentData.previousSchools || null,
      specialTalents: studentData.specialTalents || null,
      siblings: studentData.siblings || [],
    };

    const studentMaster = await StudentMaster.create(studentMasterData);

    // 4. Update student with correct registerNo
    newStudent.registerNo = registerNo;
    await newStudent.save();

    if (req.body) {
      res.status(201).json(studentMaster);
      return;
    }
    return studentMaster;
  } catch (error) {
    console.log(error);
    if (req.body) {
      res.status(500).json({ message: error.message });
      return;
    }
    return error.message;
  }
};

// MARK AS EXIT
exports.markStudentAsExit = async (req, res) => {
  try {
    const { id } = req.params;
    const { dateOfExit } = req.body;
    console.log(id, "------------Master ID--------------");

    // Find the main student record
    const studentMaster = await StudentMaster.findById(id);
    if (!studentMaster) {
      return res.status(404).json({ message: "Student not found" });
    }

    const { studentId } = studentMaster;
    console.log(studentId, "-----------------Datahub Id-----------");

    // Update the StudentMaster record
    const updatedMaster = await StudentMaster.findByIdAndUpdate(
      id,
      {
        dateOfExit,
        isActive: "False", // Consider using Boolean false instead of string
      },
      { new: true }
    );

    // Archive corresponding Student record
    await StudentService.studentDelete(studentId);
    // await Student.findByIdAndUpdate(
    //   studentId,
    //   { archive: true },
    //   { new: true }
    // );

    res.json(updatedMaster);
  } catch (error) {
    console.error("Error in markStudentAsExit:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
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

exports.getStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await StudentMaster.findOne({ studentId: id }).select(
      "-feeAmount"
    );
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
