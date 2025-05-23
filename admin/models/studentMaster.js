const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
  registerNo: { type: String },
  name: { type: String },
  sex: { type: String },
  dob: { type: String },
  dataOfJoining: { type: String },
  dateOfExit: { type: String }, // or use Date if always a proper date
  fathersName: { type: String },
  mothersName: { type: String },
  city: { type: String },
  pinCode: { type: String },
  mobileNo1: { type: String },
  mobileNo2: { type: String },
  bloodGroup: { type: String },
  email: { type: String },
  typeOfDisabilityInBook: { type: String },
  percentOfDisability: { type: String }, // renamed from %ofDisability
  pdBookNo: { type: String },
  no: { type: String },
  bankAccountNo: { type: String },
  bankAndBranch: { type: String }, // replaced "bank&branch"
  smartCardNo: { type: String },
  aadharNo: { type: String },
  udidNo: { type: String },
  address: { type: String },
  isActive: { type: String }, // use Boolean instead of string if storing true/false
  studentId: { type: String },
  feeAmount: { type: String },
  caste: { type: String },
});

module.exports = mongoose.model("StudentMaster", studentSchema);
