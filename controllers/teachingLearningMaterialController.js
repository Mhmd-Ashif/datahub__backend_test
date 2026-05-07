// const teachingLearningMaterialService = require('../services/teachingLearningMaterialService');

// // Create Teaching Learning Material
// const createMaterial = async (req, res) => {
//   try {
//     const materialData = req.body; // Assuming the request body contains the material data
//     const newMaterial = await teachingLearningMaterialService.createTeachingLearningMaterial(materialData);
//     res.status(201).json({ success: true, data: newMaterial });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

// // Get all Teaching Learning Materials
// const getAllMaterials = async (req, res) => {
//     console.log('hi')
//   try {
//     const materials = await teachingLearningMaterialService.getAllTeachingLearningMaterials();
//     console.log(materials)
//     res.status(200).json({ success: true, data: materials });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

// // Get a single Teaching Learning Material by ID
// const getMaterialById = async (req, res) => {
//   try {
//     const material = await teachingLearningMaterialService.getTeachingLearningMaterialById(req.params.id);
//     if (!material) {
//       return res.status(404).json({ success: false, message: 'Material not found' });
//     }
//     res.status(200).json({ success: true, data: material });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

// // Update a Teaching Learning Material
// const updateMaterial = async (req, res) => {
//   try {
//     const updatedMaterial = await teachingLearningMaterialService.updateTeachingLearningMaterial(req.params.id, req.body);
//     if (!updatedMaterial) {
//       return res.status(404).json({ success: false, message: 'Material not found' });
//     }
//     res.status(200).json({ success: true, data: updatedMaterial });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

// // Delete Teaching Learning Material
// const deleteMaterial = async (req, res) => {
//   try {
//     const deletedMaterial = await teachingLearningMaterialService.deleteTeachingLearningMaterial(req.params.id);
//     if (!deletedMaterial) {
//       return res.status(404).json({ success: false, message: 'Material not found' });
//     }
//     res.status(200).json({ success: true, message: 'Material deleted successfully' });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

// module.exports = {
//   createMaterial,
//   getAllMaterials,
//   getMaterialById,
//   updateMaterial,
//   deleteMaterial,
// };

// const TeachingLearningMaterial = require("../models/teachingLearningMaterial");
const { TeachingLearningMaterial } = require("../models/models");
const asyncHandler = require("express-async-handler");
const {
  addInspection,
  updateInspection,
  deleteInspection,
  updateInspectionService,
} = require("../services/teachingLearningMaterialService");

// Get all materials
const getAllMaterials = asyncHandler(async (req, res) => {
  const materials = await TeachingLearningMaterial.find()
    .populate("userId", "userName") // Populate the userId field with userName
    .sort({ createdAt: -1 }); // Sort by createdAt in descending order (newest first)

  res.status(200).json({ data: materials });
});

// Create a new material entry with multiple materials
const createMaterial = asyncHandler(async (req, res) => {
  const {
    userName,
    userId,
    title,
    materials,
    requested,
    id,
    newRequestedMaterial,
  } = req.body;
  if (requested) {
    try {
      const updated = await TeachingLearningMaterial.findByIdAndUpdate(
        id,
        {
          $push: {
            requestedMaterials: {
              $each: [newRequestedMaterial],
              $position: 0,
            },
          },
        },
        { new: true },
      );

      if (!updated) {
        return res.status(404).json({ message: "Material not found" });
      }

      res.status(200).json({ data: updated });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  } else {
    const materialEntry = await TeachingLearningMaterial.create({
      userName,
      userId,
      title,
      materials,
    });
    res.status(201).json({ data: materialEntry });
  }
});

// Update a material entry (add, edit, or delete materials in the array)
const updateMaterial = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, materials, requested, updatedMaterials } = req.body;
  if (requested) {
    console.log("this is reqeusted");
    console.log(req.body);
    try {
      const updated = await TeachingLearningMaterial.findByIdAndUpdate(
        id,
        { $set: { requestedMaterials: updatedMaterials } },
        { new: true },
      );

      if (!updated) {
        return res
          .status(404)
          .json({ message: "TeachingLearningMaterial not found" });
      }

      res.status(200).json({ data: updated });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  } else {
    const materialEntry = await TeachingLearningMaterial.findByIdAndUpdate(
      id,
      { title, materials },
      { new: true },
    );
    res.status(200).json({ data: materialEntry });
  }
});

// Delete a material entry
const deleteMaterial = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Retrieve the current material to know its archive status
  const material = await TeachingLearningMaterial.findById(id);
  if (!material) {
    return res.status(404).json({ message: "Material not found" });
  }

  // Toggle the current archive status
  const updatedMaterial = await TeachingLearningMaterial.findByIdAndUpdate(
    id,
    { archieved: !material.archieved },
    { new: true }, // Return the updated document
  );

  res.status(200).json({
    message: material.archieved
      ? "Material recovered successfully"
      : "Material archived successfully",
    data: updatedMaterial,
  });
});

// Delete a material entry
const deleteMaterialPermanent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const material = await TeachingLearningMaterial.findById(id);
  if (!material) {
    return res.status(404).json({ message: "Material not found" });
  }

  const delMaterial = await TeachingLearningMaterial.findByIdAndDelete(id);

  res.status(200).json({
    message: "Material Deleted Successfully",
    data: delMaterial,
  });
});

// Add a new inspection to a specific material
const _addInspection = asyncHandler(async (req, res) => {
  const { materialId } = req.params;
  console.log("this is controller " + materialId);
  const material = await addInspection(materialId, req.body);
  res.status(201).json({ data: material });
});

// Update an inspection
const _updateInspection = asyncHandler(async (req, res) => {
  const { materialId, inspectionId } = req.params;
  console.log(materialId, inspectionId);
  const material = await updateInspection(materialId, inspectionId, req.body);
  res.status(200).json({ data: material });
});

// Delete an inspection
const _deleteInspection = asyncHandler(async (req, res) => {
  const { materialId, inspectionId } = req.params;
  const material = await deleteInspection(materialId, inspectionId);
  res
    .status(200)
    .json({ message: "Inspection deleted successfully", data: material });
});

const updateInduvidualInspection = async (req, res) => {
  try {
    console.log("control reaches controller");
    console.log(req.body);
    const { id, type, text, date, userId, staffType } = req.body;

    if (!["inspection1", "inspection2"].includes(type)) {
      return res.status(400).json({ message: "Invalid inspection type" });
    }

    const updatedDoc = await updateInspectionService({
      id,
      type,
      text,
      date,
      userId,
      staffType,
    });

    if (!updatedDoc) {
      return res.status(404).json({ message: "Material not found" });
    }
    console.log("insp done");
    res.status(200).json({ message: "Inspection updated", data: updatedDoc });
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// const transferTeachingMaterial = async (req, res) => {
//   console.log("this is data incoming");

//   const { from, to, title, materials, materialId, currentEntryId } = req.body;

//   const transferObject = {
//     from,
//     to,
//     title,
//     materials,
//     date: new Date(),
//     materialId,
//     currentEntryId,
//   };

//   console.log("req coming here", transferObject);

//   try {
//     const update1 = await TeachingLearningMaterial.findByIdAndUpdate(
//       currentEntryId,
//       { $push: { transfers: transferObject } },
//       { new: true }
//     );

//     const update2 = await TeachingLearningMaterial.findByIdAndUpdate(
//       materialId,
//       { $push: { transfers: transferObject } },
//       { new: true }
//     );

//     res.status(200).json({
//       message: "Transfer data updated successfully",
//       updatedCurrent: update1,
//       updatedMaterial: update2,
//     });
//   } catch (error) {
//     console.error("Transfer Error:");
//     res.status(500).json({ message: "Transfer failed", error });
//   }
// };
// v2
// const transferTeachingMaterial = async (req, res) => {
//   const { from, to, title, materials, materialId, currentEntryId } = req.body;

//   const transferObject = {
//     from,
//     to,
//     title,
//     materials,
//     date: new Date(),
//     materialId,
//     currentEntryId,
//   };

//   try {
//     const currentEntry = await TeachingLearningMaterial.findById(currentEntryId);
//     const targetMaterial = await TeachingLearningMaterial.findById(materialId);

//     if (!currentEntry || !targetMaterial) {
//       return res.status(404).json({ message: "Entries not found" });
//     }

//     // 1. Reduce quantity or remove materials in currentEntry
//     currentEntry.materials = currentEntry.materials.reduce((acc, mat) => {
//       const selected = materials.find((m) => m._id === String(mat._id));
//       if (selected) {
//         const newQty = mat.quantity - selected.selectedQuantity;
//         if (newQty > 0) {
//           acc.push({ ...mat.toObject(), quantity: newQty });
//         }
//       } else {
//         acc.push(mat);
//       }
//       return acc;
//     }, []);

//     // 2. Add/merge materials in targetMaterial
//     materials.forEach((mat) => {
//       const existingMatIndex = targetMaterial.materials.findIndex(
//         (m) => String(m._id) === String(mat._id)
//       );

//       if (existingMatIndex !== -1) {
//         targetMaterial.materials[existingMatIndex].quantity += mat.selectedQuantity;
//       } else {
//         const newMaterial = {
//           ...mat,
//           quantity: mat.selectedQuantity,
//         };
//         delete newMaterial.selectedQuantity;
//         targetMaterial.materials.push(newMaterial);
//       }
//     });

//     // 3. Push transfer logs
//     currentEntry.transfers.push(transferObject);
//     targetMaterial.transfers.push(transferObject);

//     await currentEntry.save();
//     await targetMaterial.save();

//     res.status(200).json({
//       message: "Transfer completed successfully",
//       updatedCurrent: currentEntry,
//       updatedMaterial: targetMaterial,
//     });
//   } catch (error) {
//     console.error("Transfer Error:", error);
//     res.status(500).json({ message: "Transfer failed", error });
//   }
// };

const transferTeachingMaterial = async (req, res) => {
  const { from, to, title, materials, materialId, currentEntryId } = req.body;

  const transferObject = {
    from,
    to,
    title,
    materials,
    date: new Date(),
    materialId,
    currentEntryId,
  };

  try {
    const currentEntry =
      await TeachingLearningMaterial.findById(currentEntryId);
    const targetMaterial = await TeachingLearningMaterial.findById(materialId);

    if (!currentEntry || !targetMaterial) {
      return res.status(404).json({ message: "Entries not found" });
    }

    // 1. Reduce quantity or remove materials in currentEntry
    // when < 1 and quantity becomes 0 remove the material from the array
    // currentEntry.materials = currentEntry.materials.reduce((acc, mat) => {
    //   const selected = materials.find((m) => m._id === String(mat._id));
    //   if (selected) {
    //     const newQty = mat.quantity - selected.selectedQuantity;
    //     if (newQty > 0) {
    //       acc.push({ ...mat.toObject(), quantity: newQty });
    //     }
    //   } else {
    //     acc.push(mat);
    //   }
    //   return acc;
    // }, []);

    for (const mat of currentEntry.materials) {
      const selected = materials.find((m) => m._id === String(mat._id));
      if (selected) {
        mat.quantity = mat.quantity - selected.selectedQuantity;
      }
    }
    currentEntry.materials = currentEntry.materials.filter((mat) => {
      const selected = materials.find((m) => m._id === String(mat._id));
      if (selected) return mat.quantity > 0;
      return true;
    });
    currentEntry.markModified("materials");

    // 2. Add/merge materials in targetMaterial
    materials.forEach((mat) => {
      const existingMatIndex = targetMaterial.materials.findIndex(
        (m) => String(m._id) === String(mat._id),
      );

      if (existingMatIndex !== -1) {
        targetMaterial.materials[existingMatIndex].quantity +=
          mat.selectedQuantity;
      } else {
        const newMaterial = {
          ...mat,
          quantity: mat.selectedQuantity,
        };
        delete newMaterial.selectedQuantity;
        targetMaterial.materials.push(newMaterial);
      }
    });

    // 3. Push transfer logs
    // send and receiver issue
    // currentEntry.transfers.push(transferObject);
    // targetMaterial.transfers.push(transferObject);

    // ADD THIS
    currentEntry.transfers.push({ ...transferObject, role: "sender" });
    targetMaterial.transfers.push({ ...transferObject, role: "receiver" });

    await currentEntry.save();
    await targetMaterial.save();

    res.status(200).json({
      message: "Transfer completed successfully",
      updatedCurrent: currentEntry,
      updatedMaterial: targetMaterial,
    });
  } catch (error) {
    console.error("Transfer Error:", error);
    res.status(500).json({ message: "Transfer failed", error });
  }
};

const updateMaterialItem = async (req, res) => {
  const { tlmId, materialId } = req.params;
  const { status, archieved } = req.body;

  try {
    const materialDoc = await TeachingLearningMaterial.findById(tlmId);
    if (!materialDoc) return res.status(404).json({ message: "Not found" });

    const material = materialDoc.materials.id(materialId);
    if (!material)
      return res.status(404).json({ message: "Material not found" });

    if (status) material.status = status;
    if (archieved !== undefined) material.archieved = archieved;

    await materialDoc.save();
    res.status(200).json({ message: "Updated successfully", material });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ message: "Error updating material", error });
  }
};

const shiftRequestedMaterial = async (req, res) => {
  const materialId = req.params.id;

  try {
    // Find the document containing the requested material
    const doc = await TeachingLearningMaterial.findOne({
      "requestedMaterials._id": materialId,
    });

    if (!doc) {
      return res
        .status(404)
        .json({ message: "Material not found in requestedMaterials" });
    }

    // Find the index of the requested material

    const index = doc.requestedMaterials.findIndex(
      (item) => item._id.toString() === materialId,
    );

    if (index === -1) {
      return res.status(404).json({ message: "Requested material not found" });
    }

    console.log("material reaches here");
    let requestedMaterial = doc.requestedMaterials[index];
    requestedMaterial = { ...requestedMaterial.toObject(), status: "none" };
    // Remove from requestedMaterials and push to materials
    doc.requestedMaterials.splice(index, 1);
    console.log(requestedMaterial);
    doc.materials.push(requestedMaterial);

    await doc.save();

    res
      .status(200)
      .json({ message: "Material shifted successfully", updatedDoc: doc });
  } catch (error) {
    console.error(
      "---------------------------------------err---------------------------------------",
    );
    console.error(error);
    console.error(
      "---------------------------------------err---------------------------------------",
    );
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  getAllMaterials,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  _addInspection,
  _updateInspection,
  _deleteInspection,
  deleteMaterialPermanent,
  updateInduvidualInspection,
  transferTeachingMaterial,
  updateMaterialItem,
  shiftRequestedMaterial,
};
