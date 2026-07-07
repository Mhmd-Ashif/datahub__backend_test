// const express = require('express');
// const router = express.Router();
// const teachingLearningMaterialController = require('../controllers/teachingLearningMaterialController');

// // Create a new Teaching Learning Material
// router.post('/', teachingLearningMaterialController.createMaterial);

// // Get all Teaching Learning Materials
// router.get('/', teachingLearningMaterialController.getAllMaterials);

// // Get a single Teaching Learning Material by ID
// router.get('/:id', teachingLearningMaterialController.getMaterialById);

// // Update Teaching Learning Material
// router.put('/:id', teachingLearningMaterialController.updateMaterial);

// // Delete Teaching Learning Material
// router.delete('/:id', teachingLearningMaterialController.deleteMaterial);

// module.exports = router;

// const express = require("express");
// const router = express.Router();
// const teachingLearningMaterialController = require("../controllers/teachingLearningMaterialController");

// // CRUD Routes
// router.get("/", teachingLearningMaterialController.getAllMaterials);
// router.post("/", teachingLearningMaterialController.createMaterial);
// router.put(
//   "/transfer",
//   teachingLearningMaterialController.transferTeachingMaterial
// );
// router.put("/:id", teachingLearningMaterialController.updateMaterial);
// router.delete("/:id", teachingLearningMaterialController.deleteMaterial);
// router.delete(
//   "/del/:id",
//   teachingLearningMaterialController.deleteMaterialPermanent
// );

// router.post(
//   "/inspection/:id",
//   teachingLearningMaterialController._addInspection
// );
// router.put(
//   "/inspection/:materialId/:inspectionId",
//   teachingLearningMaterialController._updateInspection
// );
// router.delete(
//   "/inspection/:materialId/:inspectionId",
//   teachingLearningMaterialController._deleteInspection
// );

// router.put(
//   "/update/induvidual/material/inspection",
//   teachingLearningMaterialController.updateInduvidualInspection
// );

// // adding induvidual inspections

// module.exports = router;

const express = require("express");
const router = express.Router();
const controller = require("../controllers/teachingLearningMaterialController");

// --- Teaching Learning Materials CRUD ---
router.get("/", controller.getAllMaterials); // Get all materials
router.post("/", controller.createMaterial); // Create new material
router.put("/transfer", controller.transferTeachingMaterial);
router.put("/:id", controller.updateMaterial); // Update material by ID
router.delete("/:id", controller.deleteMaterial); // Soft delete material by ID
router.delete("/del/:id", controller.deleteMaterialPermanent); // Permanent delete

// --- Transfer materials ---
router.get("/staff/:userId", controller.getMaterialsByStaff);

// --- Inspections ---
// Add inspection to material
router.post("/inspection/:materialId", controller._addInspection);

router.put("/shift-material/:id", controller.shiftRequestedMaterial);

// Update specific inspection for a material
router.put(
  "/inspection/:materialId/:inspectionId",
  controller._updateInspection,
);

// Delete specific inspection from a material
router.delete(
  "/inspection/:materialId/:inspectionId",
  controller._deleteInspection,
);

// --- Update a specific material item inside a TLM ---
router.put("/:tlmId/material/:materialId", controller.updateMaterialItem);

// Update individual inspection (bulk or special case)
router.put(
  "/update/induvidual/material/inspection",
  controller.updateInduvidualInspection,
);

module.exports = router;
