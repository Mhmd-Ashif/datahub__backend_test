const mongoose = require("mongoose");

/**
 * One row per saved change to a staff member's access: who changed it, when,
 * and exactly which permissions flipped. Written by the server only.
 */
const AccessAuditSchema = new mongoose.Schema(
  {
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },
    staffName: String,
    changedBy: {
      id: String,
      kind: { type: String, enum: ["admin", "staff"] },
      name: String,
    },
    changes: [
      {
        _id: false,
        view: String,
        field: { type: String, enum: ["canView", "canEdit"] },
        from: Boolean,
        to: Boolean,
      },
    ],
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

AccessAuditSchema.index({ staffId: 1, createdAt: -1 });

module.exports = mongoose.model("AccessAudit", AccessAuditSchema);
