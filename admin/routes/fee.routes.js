const express = require("express");
const router = express.Router();
const feeController = require("../controllers/fee.controller");

router.post("/", feeController.createFee);
router.put("/:id", feeController.editFee);
router.delete("/:id", feeController.deleteFee);
router.get("/", feeController.getAllFees);
router.get("/:id", feeController.getFee);
router.get("/student/:studentId", feeController.getFeesForStudent);
router.post("/set-period", feeController.setCurrentPeriod);
router.get("/get-period", feeController.getCurrentPeriod);

module.exports = router;
