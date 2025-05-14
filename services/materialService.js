const MaterialList = require("../models/LearningMaterials/materialList.model");

const getAllMaterials = async (staffId) => {
  return MaterialList.findOne({ staffId });
};

const addMaterials = async (staffId, newMaterials) => {
  let materialList = await MaterialList.findOne({ staffId });
  if (!materialList) {
    materialList = new MaterialList({ staffId, materials: [] });
  }
  materialList.materials.push(...newMaterials);
  materialList.lastUpdatedDate = new Date();
  return materialList.save();
};

const updateMaterial = async (staffId, materialId, updatedData) => {
  return MaterialList.findOneAndUpdate(
    { staffId, "materials._id": materialId },
    {
      $set: Object.fromEntries(
        Object.entries(updatedData).map(([key, value]) => [
          `materials.$.${key}`,
          value,
        ])
      ),
    },
    { new: true }
  );
};

const deleteMaterial = async (staffId, materialId) => {
  return MaterialList.findOneAndUpdate(
    { staffId },
    { $pull: { materials: { _id: materialId } } },
    { new: true }
  );
};

const archiveMaterial = async (staffId, materialId) => {
  return updateMaterial(staffId, materialId, { isArchived: true });
};

const archiveAllMaterials = async (staffId) => {
  return MaterialList.findOneAndUpdate(
    { staffId },
    { isArchived: true, lastUpdatedDate: new Date() },
    { new: true }
  );
};

const updateTransferDetails = async (staffId, materialId, transferDetails) => {
  return updateMaterial(staffId, materialId, { transferDetails });
};

const updateInspection = async (
  staffId,
  materialId,
  inspectionNumber,
  inspectionData
) => {
  const field = inspectionNumber === "1" ? "inspectionOne" : "inspectionTwo";
  return updateMaterial(staffId, materialId, { [field]: inspectionData });
};

module.exports = {
  getAllMaterials,
  addMaterials,
  updateMaterial,
  deleteMaterial,
  archiveMaterial,
  archiveAllMaterials,
  updateTransferDetails,
  updateInspection,
};
