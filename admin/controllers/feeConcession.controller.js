const FeeConcessionRequest = require("../models/feeConcession");
const StudentMaster = require("../models/studentMaster");
const Notification = require("../models/notification");

// Generate auto-incremented receipt number
const generateConcessionReceiptNo = async () => {
  const year = new Date().getFullYear();
  const academicYear = `${year}-${year + 1}`;
  const count = (await FeeConcessionRequest.countDocuments()) + 1;
  return `C-${String(count).padStart(4, "0")}/${academicYear}`;
};

// Admin: Initiate request with minimal info
exports.initiateRequest = async (req, res) => {
  try {
    const concessionReceiptNo = await generateConcessionReceiptNo();
    const id = req.body.studentId;
    const student = await StudentMaster.findOne({
      _id: id,
    });

    const newRequest = new FeeConcessionRequest({
      concessionReceiptNo,
      studentId: req.body.studentId,
      fatherOrMotherName: student.fathersName || student.mothersName || "",
      studentName: student.name,
      status: "Pending",
    });

    const saved = await newRequest.save();
    res.status(201).json(saved);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Failed to initiate request", error: err });
  }
};

// Parent: Update request with full details
exports.updateRequest = async (req, res) => {
  try {
    const updated = await FeeConcessionRequest.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );
    if (!updated) return res.status(404).json({ message: "Request not found" });
    await new Notification({
      for: "superAdmin",
      content: `Fee concession form is updated. Check it out!`,
    }).save();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: "Failed to update request", error: err });
  }
};

// Get all requests
exports.getAllRequests = async (req, res) => {
  try {
    const requests = await FeeConcessionRequest.find().sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: "Error fetching requests", error: err });
  }
};

// Get one request by ID
exports.getRequestById = async (req, res) => {
  try {
    const request = await FeeConcessionRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });
    res.json(request);
  } catch (err) {
    res.status(500).json({ message: "Error fetching request", error: err });
  }
};

// Get all requests for a specific student
exports.getRequestsForStudent = async (req, res) => {
  try {
    const requests = await FeeConcessionRequest.find({
      studentId: req.params.studentId,
    });
    res.json(requests);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching student requests", error: err });
  }
};

// Delete request
exports.deleteRequest = async (req, res) => {
  try {
    const deleted = await FeeConcessionRequest.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Request not found" });
    res.json({ message: "Request deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete request", error: err });
  }
};
