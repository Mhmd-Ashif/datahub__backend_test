// const express = require("express");
// const router = express.Router();
// const Donation = require("../models/donation");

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

// router.post("/", async (req, res) => {
//   console.log("Received donation data:", req.body);
//   try {
//     const financialYear = getFinancialYear();

//     // Find the latest donation to get the last receipt number
//     const lastDonation = await Donation.findOne({}).sort({ createdAt: -1 });

//     console.log("Last donation found:", lastDonation);

//     let newReceiptNo;

//     if (!lastDonation || !lastDonation.receiptNumber) {
//       console.log("No previous donations found, starting new receipt number.");
//       newReceiptNo = `0001 / ${financialYear}`;
//     } else {
//       const lastReceipt = lastDonation.receiptNumber;
//       const [numberPart] = lastReceipt.split(" / ");
//       const newNumber = String(parseInt(numberPart) + 1).padStart(4, "0");
//       newReceiptNo = `${newNumber} / ${financialYear}`;
//     }

//     const donation = new Donation({
//       ...req.body,
//       receiptNumber: newReceiptNo,
//     });

//     console.log("New donation object:", donation);

//     await donation.save();
//     res.status(201).json(donation);
//   } catch (err) {
//     res.status(400).json({ error: err.message });
//   }
// });

// // Get all donations
// router.get("/", async (req, res) => {
//   try {
//     const donations = await Donation.find().sort({ date: -1 });
//     res.json(donations);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

// // Get donation by ID
// router.get("/:id", async (req, res) => {
//   try {
//     const donation = await Donation.findById(req.params.id);
//     if (!donation) return res.status(404).json({ error: "Not found" });
//     res.json(donation);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

// // Update donation
// router.put("/:id", async (req, res) => {
//   try {
//     const donation = await Donation.findByIdAndUpdate(req.params.id, req.body, {
//       new: true,
//     });
//     if (!donation) return res.status(404).json({ error: "Not found" });
//     res.json(donation);
//   } catch (err) {
//     res.status(400).json({ error: err.message });
//   }
// });

// // Delete donation
// router.delete("/:id", async (req, res) => {
//   try {
//     const result = await Donation.findByIdAndDelete(req.params.id);
//     if (!result) return res.status(404).json({ error: "Not found" });
//     res.json({ message: "Deleted successfully" });
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

// module.exports = router;
const express = require("express");
const router = express.Router();
const Donation = require("../models/donation");

const getFinancialYear = () => {
  const now = new Date();
  const year = now.getFullYear();
  const startYear = now.getMonth() < 3 ? year - 1 : year;
  const endYear = startYear + 1;
  return `${startYear}-${endYear}`;
};

router.post("/", async (req, res) => {
  console.log("Received donation data:", req.body);
  try {
    const financialYear = getFinancialYear();

    // Find the latest donation within the current financial year only
    const lastDonation = await Donation.findOne({
      receiptNumber: { $regex: `/ ${financialYear}$` },
    }).sort({ createdAt: -1 });

    console.log("Last donation found:", lastDonation);

    let newReceiptNo;

    if (!lastDonation || !lastDonation.receiptNumber) {
      console.log("No previous donations found for this financial year, starting from 0001.");
      newReceiptNo = `0001 / ${financialYear}`;
    } else {
      const lastReceipt = lastDonation.receiptNumber;
      const [numberPart] = lastReceipt.split(" / ");
      const newNumber = String(parseInt(numberPart) + 1).padStart(4, "0");
      newReceiptNo = `${newNumber} / ${financialYear}`;
    }

    const donation = new Donation({
      ...req.body,
      receiptNumber: newReceiptNo,
    });

    console.log("New donation object:", donation);

    await donation.save();
    res.status(201).json(donation);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all donations
router.get("/", async (req, res) => {
  try {
    const donations = await Donation.find().sort({ date: -1 });
    res.json(donations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get donation by ID
router.get("/:id", async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) return res.status(404).json({ error: "Not found" });
    res.json(donation);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update donation
router.put("/:id", async (req, res) => {
  try {
    const donation = await Donation.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!donation) return res.status(404).json({ error: "Not found" });
    res.json(donation);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete donation
router.delete("/:id", async (req, res) => {
  try {
    const result = await Donation.findByIdAndDelete(req.params.id);
    if (!result) return res.status(404).json({ error: "Not found" });
    res.json({ message: "Deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;