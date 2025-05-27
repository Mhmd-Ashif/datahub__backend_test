const express = require("express");
const adminController = require("../controllers/adminController");

const router = express.Router();

router.post("/admin", adminController.createAdmin);
router.post("/staff", adminController.createStaff);
router.put("/staff/:id", adminController.updateStaff);
router.delete("/staff/:id", adminController.deleteStaff);
router.get("/staffs", adminController.getStaffs);
//new
router.get("/students", adminController.getStudents);
router.get("/students/:id", adminController.getStudentById);
router.put("/admin/staff/add-student", adminController.addStudents);
router.put("/admin/staff/remove-student", adminController.removeStudents);
router.put("/admin/staff/access", adminController.editAccess);

router.get("/admin/get-all-staff-usernames", adminController.getUsernames);

module.exports = router;
