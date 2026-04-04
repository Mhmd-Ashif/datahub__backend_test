const express = require("express");
const studentController = require("../controllers/studentController");
const router = express.Router();
const multer = require("multer");
const { uploadToS3, deleteFromS3 } = require("../utils/s3");
const { Student } = require("../models/models");

// admin side
router.post("/", studentController.createStudent);
router.get("/", studentController.getStudents);

router.get(
  "/:studentId/consolidation-options",
  studentController.getStudentConsolidationOptions
);
router.get(
  "/:studentId/consolidated-assessment",
  studentController.getConsolidatedAssessment
);

// get individual student by id
router.get("/:id", studentController.getStudent);

// add a update fee
router.put("/fee/:id", studentController.updateFee);
// update only name - phonenumber - level
router.put("/update/:id", studentController.updateStudents);
// delete student
router.delete("/:id", studentController.delStudent);
router.delete("/del/:id", studentController.delPermanentStudent);
// users side
router.post("/login", studentController.loginStudent);
router.put("/forget-password", studentController.forgetPassword);

router.get("/all-assessments/:id", studentController.getAllAssessments);

//new
router.get("/admin/get-students", studentController.getStudents);
router.get("/user/:id/get-students", studentController.getUserStudents);

// growth and dev
router.post(
  "/:id/growthanddevelopment",
  studentController.createGrowthAndDevelopment
);
router.put(
  "/:id/growthanddevelopment/:recordId",
  studentController.updateGrowthAndDevelopment
);
router.delete(
  "/:id/growthanddevelopment/:recordId",
  studentController.deleteGrowthAndDevelopment
);

const upload = multer({ storage: multer.memoryStorage() });

router.get("/:studentId/profile-pic", async (req, res) => {
  try {
    const { studentId } = req.params;

    const student = await Student.findById(studentId).select("profilePic");
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    res.json({
      success: true,
      profilePicUrl: student.profilePic || null,
    });
  } catch (error) {
    console.error("Error fetching profile picture:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

router.get("/is-active/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const student = await Student.findOne({ _id: id });
    if (student.archive) {
      res.status(200).json({ message: "inactive" });
    } else {
      res.status(200).json({ message: "active" });
    }
  } catch (error) {
    console.error("Error checking student active:", error);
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
      const student = await Student.findById(req.params.id);
      if (!student)
        return res.status(404).json({ message: "Student not found" });

      // Delete old profile pic if exists
      if (student.profilePic) {
        await deleteFromS3(student.profilePic);
      }

      const imageUrl = await uploadToS3(req.file);
      student.profilePic = imageUrl;
      await student.save();

      res.json({ message: "Profile picture uploaded", imageUrl });
    } catch (error) {
      console.error("Error uploading profile picture:", error);
      res.status(500).json({ error: error.message });
    }
  }
);

// Upload new photos (multiple)
router.post(
  "/upload-photos/:id",
  upload.array("photos", 10),
  async (req, res) => {
    try {
      const student = await Student.findById(req.params.id);
      if (!student)
        return res.status(404).json({ message: "Student not found" });

      const uploadedImages = await Promise.all(
        req.files.map(async (file) => {
          const url = await uploadToS3(file);
          return { url, context: req.body.context || "" };
        })
      );

      student.photos.push(...uploadedImages);
      await student.save();

      res.json({ message: "Photos uploaded", photos: uploadedImages });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

module.exports = router;
