const BonafideRequest = require("../models/bonafide");
const Notification = require("../models/notification");

// Create a new bonafide request
exports.createRequest = async (req, res) => {
  try {
    const newRequest = new BonafideRequest(req.body);
    const savedRequest = await newRequest.save();
    await new Notification({
      for: "superAdmin",
      content: `New bonafide request received. Check it out!`,
    }).save();
    res.status(201).json(savedRequest);
  } catch (error) {
    res.status(500).json({ message: "Failed to create request", error });
  }
};

// Get all bonafide requests
exports.getAllRequests = async (req, res) => {
  try {
    const requests = await BonafideRequest.find().sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch requests", error });
  }
};

// Get a single request by ID
exports.getRequestById = async (req, res) => {
  try {
    const request = await BonafideRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });
    res.json(request);
  } catch (error) {
    res.status(500).json({ message: "Error fetching request", error });
  }
};

// Get all requests for a specific student
exports.getRequestsForStudent = async (req, res) => {
  try {
    const requests = await BonafideRequest.find({
      studentId: req.params.studentId,
    });
    res.json(requests);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to fetch student's requests", error });
  }
};

// Update a request (e.g., approve, reject, or modify)
exports.updateRequest = async (req, res) => {
  try {
    const updated = await BonafideRequest.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );
    if (!updated) return res.status(404).json({ message: "Request not found" });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: "Failed to update request", error });
  }
};

// Delete a request
exports.deleteRequest = async (req, res) => {
  try {
    const deleted = await BonafideRequest.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Request not found" });
    res.json({ message: "Request deleted" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete request", error });
  }
};
