const express = require("express");
const router = express.Router();
const bonafideController = require("../controllers/bonafide.controller");

// Create a new request
router.post("/", bonafideController.createRequest);

// Get all requests
router.get("/", bonafideController.getAllRequests);

// Get a single request by ID
router.get("/:id", bonafideController.getRequestById);

// Get all requests for a specific student
router.get("/student/:studentId", bonafideController.getRequestsForStudent);

// Update a request (e.g., approve/reject)
router.put("/:id", bonafideController.updateRequest);

// Delete a request
router.delete("/:id", bonafideController.deleteRequest);

module.exports = router;
