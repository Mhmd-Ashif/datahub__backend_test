const { TeachingLearningMaterial } = require("../models/models");
const mongoose = require("mongoose");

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
      "userName",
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
    console.log(id);
    const material = await TeachingLearningMaterial.findById(id);
    if (!material) {
      throw new Error("Teaching material not found");
    }
    material.inspections.push(inspectionData);
    return await material.save();
  } catch (error) {
    console.log(error);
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
      (inspection) => inspection.userName != inspectionId,
    );

    return await material.save();
  } catch (error) {
    throw new Error("Error deleting inspection: " + error.message);
  }
};

const updateInspectionService = async ({
  id,
  type,
  text,
  date,
  userId,
  staffType,
}) => {
  console.log("control reaches service layer");

  const materialId = new mongoose.Types.ObjectId(id);

  // Step 1: Find the parent document that contains the material
  const doc = await TeachingLearningMaterial.findOne({
    "materials._id": materialId,
  });

  if (!doc) return null;

  // Step 2: Find the material index
  const material = doc.materials.id(materialId);
  if (!material) return null;

  // Step 3: Update the correct inspection field
  if (type === "inspection1") {
    material.inspection1 = {
      text,
      date: new Date(date),
      staffReference: userId,
      staffType,
    };
  } else if (type === "inspection2") {
    material.inspection2 = {
      text,
      date: new Date(date),
      staffReference: userId,
      staffType,
    };
  } else {
    throw new Error("Invalid inspection type");
  }

  // Step 4: Save the entire document
  const updatedDoc = await doc.save();
  return updatedDoc;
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
  updateInspectionService,
};
