const express = require("express");
const router = express.Router();

const {
  getAllDonor,
  createDonor,
  editDonor,
  deleteDonor,
} = require("../controllers/donor.controller");

// GET all donors
router.get("/", getAllDonor);

// CREATE donor
router.post("/", createDonor);

// EDIT donor
router.put("/:id", editDonor);

// DELETE donor
router.delete("/:id", deleteDonor);

module.exports = router;
