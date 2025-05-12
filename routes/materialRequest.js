const express = require("express");
const router = express.Router();
const requestService = require("../services/requestService");

router.get("/:staffId", async (req, res) => {
  const result = await requestService.getAllRequestsByStaff(req.params.staffId);
  res.json(result);
});

router.get("/", async (req, res) => {
  const result = await requestService.getAllRequests();
  res.json(result);
});

router.post("/:staffId", async (req, res) => {
  const result = await requestService.createRequest(
    req.params.staffId,
    req.body
  );
  res.json(result);
});

router.put("/:requestId", async (req, res) => {
  const result = await requestService.updateRequest(
    req.params.requestId,
    req.body
  );
  res.json(result);
});

router.put("/:requestId/material/:itemId/status", async (req, res) => {
  try {
    const result = await requestService.updateRequestItemStatus(
      req.params.requestId,
      req.params.itemId,
      req.body.status // assuming you're passing a `status` in the request body
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
