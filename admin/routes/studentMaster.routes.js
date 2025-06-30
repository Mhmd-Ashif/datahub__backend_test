const express = require("express");
const router = express.Router();
const studentMasterController = require("../controllers/studentMaster.controller");

// POST - Create student master
router.post("/", studentMasterController.createStudentMaster);
router.get("/", studentMasterController.getAllStudentMasters);

// PATCH - Mark as exit
router.patch("/exit/:id", studentMasterController.markStudentAsExit);

// DELETE - Delete
router.delete("/:id", studentMasterController.deleteStudentMaster);

router.put("/:id", studentMasterController.editStudentMaster);

// GET - Individual
router.get("/:id", studentMasterController.getStudentMaster);

router.get("/student/:id", studentMasterController.getStudent);

module.exports = router;
