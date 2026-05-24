const AdminLeave = require("../models/adminLeave");
const Notification = require("../models/notification");
const { Admin } = require("../../models/models"); // adjust path
const { Staff } = require("../../models/models"); // adjust path

exports.createLeave = async (req, res) => {
  try {
    const { submittedBy } = req.body;

    // Auto-detect which collection this ID belongs to
    let submittedByModel = null;
    let role = null;

    const adminUser = await Admin.findById(submittedBy).lean();
    if (adminUser) {
      submittedByModel = "Admin";
      role = adminUser.role || "adminadmin"; // adjust field name to whatever Admin stores
    } else {
      const staffUser = await Staff.findById(submittedBy).lean();
      if (staffUser) {
        submittedByModel = "Staff";
        role = staffUser.role; // adjust field name to whatever Staff stores
      }
    }

    if (!submittedByModel) {
      return res
        .status(404)
        .json({ error: "User not found in Admin or Staff collection" });
    }

    const leave = await AdminLeave.create({
      ...req.body,
      submittedByModel,
      role,
    });

    await new Notification({
      for: "admin",
      content: `New ${req.body.type} request received from ${role}. Check it out!`,
    }).save();

    res.status(201).json(leave);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.changeStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const updated = await AdminLeave.findByIdAndUpdate(
      id,
      { status },
      { new: true },
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
