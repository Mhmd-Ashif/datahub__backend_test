const express = require("express");
const router = express.Router();
const BankVoucher = require("../models/bankVoucher");

const getFinancialYear = () => {
  const now = new Date();
  const year = now.getFullYear();
  const startYear = now.getMonth() < 3 ? year - 1 : year;
  const endYear = startYear + 1;
  return `${startYear}-${endYear}`;
};

router.post("/", async (req, res) => {
  try {
    const financialYear = getFinancialYear();
    const last = await BankVoucher.findOne({
      bankVoucherNumber: { $regex: `/ ${financialYear}$` },
    }).sort({ createdAt: -1 });

    let newNo;
    if (!last?.bankVoucherNumber) {
      newNo = `0001 / ${financialYear}`;
    } else {
      const [numberPart] = last.bankVoucherNumber.split(" / ");
      newNo = `${String(parseInt(numberPart) + 1).padStart(4, "0")} / ${financialYear}`;
    }

    const voucher = new BankVoucher({ ...req.body, bankVoucherNumber: newNo });
    await voucher.save();
    res.status(201).json(voucher);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const vouchers = await BankVoucher.find().sort({ date: -1 });
    res.json(vouchers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const voucher = await BankVoucher.findById(req.params.id);
    if (!voucher) return res.status(404).json({ error: "Not found" });
    res.json(voucher);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const voucher = await BankVoucher.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true },
    );
    if (!voucher) return res.status(404).json({ error: "Not found" });
    res.json(voucher);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const result = await BankVoucher.findByIdAndDelete(req.params.id);
    if (!result) return res.status(404).json({ error: "Not found" });
    res.json({ message: "Deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
