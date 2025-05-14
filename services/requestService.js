const RequestMaterials = require("../models/LearningMaterials/requestMaterial.model");

const getAllRequestsByStaff = async (staffId) => {
  return RequestMaterials.find({ staffId });
};

const getAllRequests = async () => {
  return RequestMaterials.find();
};

const createRequest = async (staffId, materials) => {
  const request = new RequestMaterials({ staffId, materials });
  return request.save();
};

const updateRequest = async (requestId, newData) => {
  return RequestMaterials.findByIdAndUpdate(
    requestId,
    { ...newData, lastUpdatedDate: new Date() },
    { new: true }
  );
};

const updateRequestItemStatus = async (requestId, itemId, status) => {
  return RequestMaterials.findOneAndUpdate(
    { _id: requestId, "materials._id": itemId },
    { $set: { "materials.$.status": status } },
    { new: true }
  );
};

const acknowledgeMaterialItem = async (requestId, itemId) => {
  return RequestMaterials.findOneAndUpdate(
    { _id: requestId, "materials._id": itemId },
    { $set: { "materials.$.staffAcknowledged": true } },
    { new: true }
  );
};

const removeRequestItem = async (requestId, itemId) => {
  return RequestMaterials.findByIdAndUpdate(
    requestId,
    { $pull: { materials: { _id: itemId } } },
    { new: true }
  );
};

const deleteRequest = async (requestId) => {
  return RequestMaterials.findByIdAndDelete(requestId);
};

module.exports = {
  getAllRequestsByStaff,
  getAllRequests,
  createRequest,
  updateRequest,
  updateRequestItemStatus,
  acknowledgeMaterialItem,
  removeRequestItem,
  deleteRequest,
};
