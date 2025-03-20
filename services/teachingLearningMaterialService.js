const { TeachingLearningMaterial } = require("../models/models");

// Create a new Teaching Learning Material
const createTeachingLearningMaterial = async (data) => {
  try {
    const newMaterial = new TeachingLearningMaterial(data);
    return await newMaterial.save();
  } catch (error) {
    throw new Error("Error creating teaching material: " + error.message);
  }
};

// Get all Teaching Learning Materials
const getAllTeachingLearningMaterials = async () => {
  try {
    return await TeachingLearningMaterial.find(); // Populate userId with userName from Staff collection
  } catch (error) {
    throw new Error("Error fetching materials: " + error.message);
  }
};

// Get a single Teaching Learning Material by ID
const getTeachingLearningMaterialById = async (id) => {
  try {
    return await TeachingLearningMaterial.findById(id).populate(
      "userId",
      "userName"
    );
  } catch (error) {
    throw new Error("Error fetching material by ID: " + error.message);
  }
};

// Update Teaching Learning Material
const updateTeachingLearningMaterial = async (id, data) => {
  try {
    return await TeachingLearningMaterial.findByIdAndUpdate(id, data, {
      new: true,
    }).populate("userId", "userName");
  } catch (error) {
    throw new Error("Error updating material: " + error.message);
  }
};

// Delete Teaching Learning Material
const deleteTeachingLearningMaterial = async (id) => {
  try {
    return await TeachingLearningMaterial.findByIdAndDelete(id);
  } catch (error) {
    throw new Error("Error deleting material: " + error.message);
  }
};

// Add a new inspection to a specific Teaching Learning Material
const addInspection = async (id, inspectionData) => {
  try {
    console.log(inspectionData);
    const material = await TeachingLearningMaterial.findById(id);
    if (!material) {
      throw new Error("Teaching material not found");
    }
    material.inspections.push(inspectionData);
    return await material.save();
  } catch (error) {
    throw new Error("Error adding inspection: " + error.message);
  }
};

// Update an existing inspection
const updateInspection = async (materialId, inspectionId, updatedData) => {
  try {
    const material = await TeachingLearningMaterial.findById(materialId);
    if (!material) {
      throw new Error("Teaching material not found");
    }

    const inspection = material.inspections.id(inspectionId);
    if (!inspection) {
      throw new Error("Inspection not found");
    }

    Object.assign(inspection, updatedData);
    return await material.save();
  } catch (error) {
    throw new Error("Error updating inspection: " + error.message);
  }
};

// Delete an inspection
const deleteInspection = async (materialId, inspectionId) => {
  try {
    const material = await TeachingLearningMaterial.findById(materialId);
    if (!material) {
      throw new Error("Teaching material not found");
    }

    material.inspections = material.inspections.filter(
      (inspection) => inspection._id.toString() !== inspectionId
    );

    return await material.save();
  } catch (error) {
    throw new Error("Error deleting inspection: " + error.message);
  }
};

module.exports = {
  createTeachingLearningMaterial,
  getAllTeachingLearningMaterials,
  getTeachingLearningMaterialById,
  updateTeachingLearningMaterial,
  deleteTeachingLearningMaterial,
  addInspection,
  deleteInspection,
  updateInspection,
};
