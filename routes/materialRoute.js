const express = require("express");
const router = express.Router();
const materialService = require("../services/materialService");

router.get("/:staffId", async (req, res) => {
  const materials = await materialService.getAllMaterials(req.params.staffId);
  res.json(materials);
});

router.post("/:staffId", async (req, res) => {
  const result = await materialService.addMaterials(req.params.staffId, req.body);
  res.json(result);
});

router.put("/:staffId/:materialId", async (req, res) => {
  const result = await materialService.updateMaterial(
    req.params.staffId,
    req.params.materialId,
    req.body
  );
  res.json(result);
});

router.delete("/:staffId/:materialId", async (req, res) => {
  const result = await materialService.deleteMaterial(
    req.params.staffId,
    req.params.materialId
  );
  res.json(result);
});

router.patch("/:staffId/:materialId/archive", async (req, res) => {
  const result = await materialService.archiveMaterial(
    req.params.staffId,
    req.params.materialId
  );
  res.json(result);
});

router.patch("/:staffId/archive", async (req, res) => {
  const result = await materialService.archiveAllMaterials(req.params.staffId);
  res.json(result);
});

router.put("/:staffId/:materialId/transfer", async (req, res) => {
  const result = await materialService.updateTransferDetails(
    req.params.staffId,
    req.params.materialId,
    req.body
  );
  res.json(result);
});

router.put("/:staffId/:materialId/inspection/:number", async (req, res) => {
  const result = await materialService.updateInspection(
    req.params.staffId,
    req.params.materialId,
    req.params.number,
    req.body
  );
  res.json(result);
});

module.exports = router;
