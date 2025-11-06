const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
  registerNo: { type: String },
  dataOfJoining: { type: String },
  dateOfExit: { type: String },
  city: { type: String },
  pinCode: { type: String },
  isActive: { type: String },
  studentId: { type: String },
  feeAmount: { type: String },
  bankName: { type: String },
  bankBranch: { type: String },

  //parents form fields
  name: { type: String },
  dob: { type: String },
  sex: { type: String },
  bloodGroup: { type: String },
  motherTongue: { type: String }, //
  caste: { type: String },
  otherCaste: { type: String },
  fathersName: { type: String },
  fathersOccupation: { type: String },
  mobileNo1: { type: String },
  mothersName: { type: String },
  mothersOccupation: { type: String }, //new
  mobileNo2: { type: String },
  whatsappNumberPreference: { type: String },
  email: { type: String },
  address: { type: String },
  emergencyContactNumber: { type: String },
  medicinesInUse: { type: String },
  previousSchools: { type: String },
  specialTalents: { type: String },

  siblings: [
    {
      name: String,
      age: String,
      relation: String,
    },
  ],

  //admin form fields
  aadharNo: { type: String },
  smartCardNo: { type: String },
  tncmhisNo: { type: String },
  pdBookNo: { type: String },
  typeOfDisabilityInBook: { type: String },
  percentOfDisability: { type: String },
  disabilityGrantRegNo: { type: String },
  udidNo: { type: String },
  udidValidityTill: { type: String },
  bankAccountNo: { type: String },
  bankAndBranch: { type: String },

  no: { type: String }, // why?
});

module.exports = mongoose.model("StudentMaster", studentSchema);
