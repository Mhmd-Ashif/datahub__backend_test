const Donor = require("../models/donor");

// GET ALL DONORS
exports.getAllDonor = async (req, res) => {
  try {
    const donors = await Donor.find().sort({ createdAt: -1 });
    res.status(200).json(donors);
  } catch (error) {
    res.status(500).json({ message: "Error fetching donors", error });
  }
};

// CREATE DONOR
exports.createDonor = async (req, res) => {
  try {
    const donor = new Donor(req.body);
    const savedDonor = await donor.save();
    res.status(201).json(savedDonor);
  } catch (error) {
    res.status(400).json({ message: "Error creating donor", error });
  }
};

// EDIT/UPDATE DONOR
exports.editDonor = async (req, res) => {
  const { id } = req.params;

  try {
    const updatedDonor = await Donor.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updatedDonor) {
      return res.status(404).json({ message: "Donor not found" });
    }

    res.status(200).json(updatedDonor);
  } catch (error) {
    res.status(400).json({ message: "Error updating donor", error });
  }
};

// DELETE DONOR
exports.deleteDonor = async (req, res) => {
  const { id } = req.params;

  try {
    const deletedDonor = await Donor.findByIdAndDelete(id);

    if (!deletedDonor) {
      return res.status(404).json({ message: "Donor not found" });
    }

    res.status(200).json({ message: "Donor deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting donor", error });
  }
};
