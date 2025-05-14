const mongoose = require("mongoose");

const RequestMaterialItemSchema = new mongoose.Schema({
  materialName: { type: String, required: true },
  quantity: { type: Number, required: true },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },
  staffAcknowledged: { type: Boolean, default: false },
});

const RequestMaterialsSchema = new mongoose.Schema({
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Staff",
    required: true,
  },
  createdDate: { type: Date, default: Date.now },
  lastUpdatedDate: { type: Date, default: Date.now },
  materials: [RequestMaterialItemSchema],
  itemsAccepted: { type: Number, default: 0 },
  itemsRejected: { type: Number, default: 0 },
  itemsPending: { type: Number, default: 0 },
});

module.exports = mongoose.model("RequestMaterials", RequestMaterialsSchema);
