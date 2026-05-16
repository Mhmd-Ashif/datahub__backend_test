// const express = require("express");
// const   router = express.Router();
// const feeController = require("../controllers/fee.controller");

// router.post("/", feeController.createFee);
// router.put("/:id", feeController.editFee);
// router.delete("/:id", feeController.deleteFee);
// router.get("/", feeController.getAllFees);
// router.get("/:id", feeController.getFee);
// router.get("/student/:studentId", feeController.getFeesForStudent);
// router.post("/set-period", feeController.setCurrentPeriod);
// router.get("/get-period", feeController.getCurrentPeriod);

// module.exports = router;
const express = require("express");
const router = express.Router();
const feeController = require("../controllers/fee.controller");

router.post("/", feeController.createFee);
router.put("/:id", feeController.editFee);
router.delete("/:id", feeController.deleteFee);
router.get("/", feeController.getAllFees);

// ── Period helpers ──────────────────────────────────────────────────────────
router.post("/set-period", feeController.setCurrentPeriod);
router.get("/get-period", feeController.getCurrentPeriod);

// ── NEW: Pending fee statement (POST — client sends students[] in body) ─────
router.post("/pending-statement", feeController.getPendingFeeStatement);

// ── Student-scoped routes ────────────────────────────────────────────────────
// NEW: next pending period for a single student (used by FeeReceiptForm)
router.get(
  "/student/:studentId/pending-period",
  feeController.getPendingPeriodForStudent,
);
router.get("/student/:studentId", feeController.getFeesForStudent);

// ── Generic ID route — must come LAST to avoid swallowing named segments ────
router.get("/:id", feeController.getFee);

module.exports = router;
