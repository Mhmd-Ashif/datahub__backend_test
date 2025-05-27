const express = require("express");
const router = express.Router();
const controller = require("../controllers/feeConcession.controller");

// Admin: initiate a new empty request
router.post("/initiate", controller.initiateRequest);

// Parent: update request with details
router.put("/:id", controller.updateRequest);

// Get all requests
router.get("/", controller.getAllRequests);

// Get single request
router.get("/:id", controller.getRequestById);

// Get requests for a specific student
router.get("/student/:studentId", controller.getRequestsForStudent);

// Delete request
router.delete("/:id", controller.deleteRequest);

module.exports = router;
