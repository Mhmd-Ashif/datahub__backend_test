const Fee = require("../models/fee");

// Generate auto-incremented receipt number based on academic year
const generateReceiptNo = async () => {
  const currentYear = new Date().getFullYear();
  const academicYear = `${currentYear}-${currentYear + 1}`;
  const count = (await Fee.countDocuments({})) + 1;
  const padded = String(count).padStart(4, "0");
  return `${padded}//${academicYear}`;
};

exports.createFee = async (req, res) => {
  try {
    const receiptNo = await generateReceiptNo();
    const newFee = new Fee({ ...req.body, receiptNo });
    await newFee.save();
    res.status(201).json(newFee);
  } catch (error) {
    res.status(500).json({ message: "Error creating fee", error });
  }
};

exports.editFee = async (req, res) => {
  try {
    const fee = await Fee.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!fee) return res.status(404).json({ message: "Fee not found" });
    res.status(200).json(fee);
  } catch (error) {
    res.status(500).json({ message: "Error editing fee", error });
  }
};

exports.deleteFee = async (req, res) => {
  try {
    const fee = await Fee.findByIdAndDelete(req.params.id);
    if (!fee) return res.status(404).json({ message: "Fee not found" });
    res.status(200).json({ message: "Fee deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting fee", error });
  }
};

exports.getAllFees = async (req, res) => {
  try {
    const fees = await Fee.find().sort({ createdAt: -1 });
    res.status(200).json(fees);
  } catch (error) {
    res.status(500).json({ message: "Error fetching fees", error });
  }
};

exports.getFee = async (req, res) => {
  try {
    const fee = await Fee.findById(req.params.id);
    if (!fee) return res.status(404).json({ message: "Fee not found" });
    res.status(200).json(fee);
  } catch (error) {
    res.status(500).json({ message: "Error fetching fee", error });
  }
};

exports.getFeesForStudent = async (req, res) => {
  try {
    const fees = await Fee.find({ studentId: req.params.studentId }).sort({
      createdAt: -1,
    });
    res.status(200).json(fees);
  } catch (error) {
    res.status(500).json({ message: "Error fetching student fees", error });
  }
};

// Optional: Set current month/period globally
let currentPeriod = null;

exports.setCurrentPeriod = (req, res) => {
  const { period } = req.body;
  if (!period) return res.status(400).json({ message: "Period is required" });
  currentPeriod = period;
  res.status(200).json({ message: `Current period set to ${period}` });
};

exports.getCurrentPeriod = (req, res) => {
  res.status(200).json({ period: currentPeriod });
};
