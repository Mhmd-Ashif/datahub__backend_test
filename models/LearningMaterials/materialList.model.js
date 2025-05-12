const mongoose = require("mongoose");

const TransferDetailsSchema = new mongoose.Schema({
  recievedFrom: { type: mongoose.Schema.Types.ObjectId, ref: "Staff" },
  recievedDate: Date,
  transferredTo: { type: mongoose.Schema.Types.ObjectId, ref: "Staff" },
  transfferedDate: Date,
});

const InspectionSchema = new mongoose.Schema({
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: "Staff" },
  inspectionDate: Date,
  review: String,
});

const MaterialItemSchema = new mongoose.Schema({
  materialName: { type: String, required: true },
  quantity: { type: Number, required: true },
  transferDetails: TransferDetailsSchema,
  createdDate: { type: Date, default: Date.now },
  lastUpdatedDate: { type: Date, default: Date.now },
  isArchived: { type: Boolean, default: false },
  inspectionOne: InspectionSchema,
  inspectionTwo: InspectionSchema,
});

const MaterialListSchema = new mongoose.Schema({
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Staff",
    required: true,
  },
  createdDate: { type: Date, default: Date.now },
  lastUpdatedDate: { type: Date, default: Date.now },
  isArchived: { type: Boolean, default: false },
  materials: [MaterialItemSchema],
});

module.exports = mongoose.model("MaterialList", MaterialListSchema);
