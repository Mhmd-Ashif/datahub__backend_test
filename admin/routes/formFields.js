const express = require("express");
const router = express.Router();
const AdminFormField = require("../models/adminFormField");
const ParentsFormField = require("../models/parentsFormField");

// Common CRUD operations for both field types
const createFieldRoutes = (Model, fieldType) => {
  // Get all active fields
  router.get(`/${fieldType}`, async (req, res) => {
    try {
      const fields = await Model.find({ isActive: true }).sort({
        questionNo: 1,
      });
      console.log(fields);
      res.json(fields);
    } catch (err) {
      console.log(err);
      res.status(500).json({ error: err.message });
    }
  });

  // Create new field
  router.post(`/${fieldType}`, async (req, res) => {
    try {
      const field = new Model(req.body);
      await field.save();
      res.status(201).json(field);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  // Update field
  router.put(`/${fieldType}/:id`, async (req, res) => {
    try {
      const updated = await Model.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
      });
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  // Soft delete field
  router.delete(`/${fieldType}/:id`, async (req, res) => {
    try {
      await Model.findByIdAndUpdate(req.params.id, { isActive: false });
      res.sendStatus(204);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });
};

createFieldRoutes(AdminFormField, "admin-fields");
createFieldRoutes(ParentsFormField, "parents-fields");

module.exports = router;
