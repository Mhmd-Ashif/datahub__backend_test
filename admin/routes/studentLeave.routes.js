const express = require("express");
const router = express.Router();
const controller = require("../controllers/studentLeave.controller");

router.post("/", controller.createLeave);
router.get("/", controller.getLeaves);
router.get("/:studentId", controller.getStudentLeaves);
router.put("/:id/status", controller.changeStatus);

module.exports = router;
