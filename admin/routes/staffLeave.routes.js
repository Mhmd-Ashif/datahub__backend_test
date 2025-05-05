const express = require("express");
const router = express.Router();
const controller = require("../controllers/staffLeave.controller");

router.post("/create", controller.createLeave);
router.get("/", controller.getLeaves);
router.get("/admin/manage", controller.getLeaveData);
router.get("/:staffId", controller.getStaffLeaveById);
router.put("/:id/status", controller.changeStatus);

module.exports = router;
