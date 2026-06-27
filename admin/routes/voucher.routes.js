// const express = require("express");
// const router = express.Router();
// const Voucher = require("../models/voucher");

// const getFinancialYear = () => {
//   const now = new Date();
//   const year = now.getFullYear();
//   const nextYear = (year + 1).toString().slice(-2);
//   const fy =
//     now.getMonth() < 3
//       ? `${year - 1} - ${year.toString().slice(-2)}`
//       : `${year} - ${nextYear}`;
//   return fy;
// };

// // Create voucher
// router.post("/", async (req, res) => {
//   try {
//     const financialYear = getFinancialYear();
//     const lastVoucher = await Voucher.findOne({}).sort({ createdAt: -1 });

//     let newVoucherNo;
//     if (!lastVoucher || !lastVoucher.voucherNumber) {
//       newVoucherNo = `0001 / ${financialYear}`;
//     } else {
//       const [numberPart] = lastVoucher.voucherNumber.split(" / ");
//       const newNumber = String(parseInt(numberPart) + 1).padStart(4, "0");
//       newVoucherNo = `${newNumber} / ${financialYear}`;
//     }

//     const voucher = new Voucher({
//       ...req.body,
//       voucherNumber: newVoucherNo,
//     });

//     await voucher.save();
//     res.status(201).json(voucher);
//   } catch (err) {
//     res.status(400).json({ error: err.message });
//   }
// });

// // Get all vouchers
// router.get("/", async (req, res) => {
//   try {
//     const vouchers = await Voucher.find().sort({ date: -1 });
//     res.json(vouchers);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

// // Get voucher by ID
// router.get("/:id", async (req, res) => {
//   try {
//     const voucher = await Voucher.findById(req.params.id);
//     if (!voucher) return res.status(404).json({ error: "Not found" });
//     res.json(voucher);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

// // Update voucher
// router.put("/:id", async (req, res) => {
//   try {
//     const voucher = await Voucher.findByIdAndUpdate(req.params.id, req.body, {
//       new: true,
//     });
//     if (!voucher) return res.status(404).json({ error: "Not found" });
//     res.json(voucher);
//   } catch (err) {
//     res.status(400).json({ error: err.message });
//   }
// });

// // Delete voucher
// router.delete("/:id", async (req, res) => {
//   try {
//     const result = await Voucher.findByIdAndDelete(req.params.id);
//     if (!result) return res.status(404).json({ error: "Not found" });
//     res.json({ message: "Deleted successfully" });
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

// module.exports = router;
const express = require("express");
const router = express.Router();
const Voucher = require("../models/voucher");

const getFinancialYear = () => {
  const now = new Date();
  const year = now.getFullYear();
  const startYear = now.getMonth() < 3 ? year - 1 : year;
  const endYear = startYear + 1;
  return `${startYear}-${endYear}`;
};

// Create voucher
router.post("/", async (req, res) => {
  try {
    const financialYear = getFinancialYear();
    const lastVoucher = await Voucher.findOne({
      voucherNumber: { $regex: `/ ${financialYear}$` },
    }).sort({ createdAt: -1 });

    let newVoucherNo;
    if (!lastVoucher || !lastVoucher.voucherNumber) {
      newVoucherNo = `0001 / ${financialYear}`;
    } else {
      const [numberPart] = lastVoucher.voucherNumber.split(" / ");
      const newNumber = String(parseInt(numberPart) + 1).padStart(4, "0");
      newVoucherNo = `${newNumber} / ${financialYear}`;
    }

    const voucher = new Voucher({
      ...req.body,
      voucherNumber: newVoucherNo,
    });

    await voucher.save();
    res.status(201).json(voucher);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all vouchers
router.get("/", async (req, res) => {
  try {
    const vouchers = await Voucher.find().sort({ date: -1 });
    res.json(vouchers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get voucher by ID
router.get("/:id", async (req, res) => {
  try {
    const voucher = await Voucher.findById(req.params.id);
    if (!voucher) return res.status(404).json({ error: "Not found" });
    res.json(voucher);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update voucher
router.put("/:id", async (req, res) => {
  try {
    const voucher = await Voucher.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!voucher) return res.status(404).json({ error: "Not found" });
    res.json(voucher);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete voucher
router.delete("/:id", async (req, res) => {
  try {
    const result = await Voucher.findByIdAndDelete(req.params.id);
    if (!result) return res.status(404).json({ error: "Not found" });
    res.json({ message: "Deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
