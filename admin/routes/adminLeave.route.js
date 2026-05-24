// routes/adminLeave.routes.js
const express = require("express");
const router = express.Router();
const controller = require("../controllers/adminLeave.controller");

router.post("/create", controller.createLeave);
router.put("/:id/status", controller.changeStatus);

module.exports = router;
