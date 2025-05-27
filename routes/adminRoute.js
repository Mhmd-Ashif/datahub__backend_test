const express = require("express");
const adminController = require("../controllers/adminController");
const multer = require("multer");
const { uploadToS3, deleteFromS3 } = require("../utils/s3");
const { Staff } = require("../models/models");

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

const upload = multer({ storage: multer.memoryStorage() });

router.get("/:staffId/profile-pic", async (req, res) => {
  try {
    const { staffId } = req.params;

    const staff = await Staff.findById(staffId).select("profilePic");
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: "Staff not found",
      });
    }

    res.json({
      success: true,
      profilePicUrl: staff.profilePic || null,
    });
  } catch (error) {
    console.error("Error fetching profile picture:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Upload or update profile picture
router.post(
  "/upload-profile/:id",
  upload.single("profilePic"),
  async (req, res) => {
    try {
      const staff = await Staff.findById(req.params.id);
      if (!staff) return res.status(404).json({ message: "Staff not found" });

      // Delete old profile pic if exists
      if (staff.profilePic) {
        await deleteFromS3(staff.profilePic);
      }

      const imageUrl = await uploadToS3(req.file);
      staff.profilePic = imageUrl;
      await staff.save();

      res.json({ message: "Profile picture uploaded", imageUrl });
    } catch (error) {
      console.error("Error uploading profile picture:", error);
      res.status(500).json({ error: error.message });
    }
  }
);

module.exports = router;
