const express = require("express");
const router = express.Router();
const basicDetailsController = require("../controllers/basicDetails.controller");

router.post("/", basicDetailsController.createQuestion);
router.get("/", basicDetailsController.getAllQuestions);
router.get("/:id", basicDetailsController.getQuestionById);
router.put("/:id", basicDetailsController.updateQuestion);
router.delete("/:id", basicDetailsController.deleteQuestion);
router.get(
  "/student/:registerNo",
  basicDetailsController.fetchStudentBasicDetails
);
router.put(
  "/student/:registerNo",
  basicDetailsController.updateStudentBasicDetails
);

module.exports = router;
