// // const Fee = require("../models/fee");

// // // Generate auto-incremented receipt number based on academic year
// // // const generateReceiptNo = async () => {
// // //   const currentYear = new Date().getFullYear();
// // //   const academicYear = `${currentYear}-${currentYear + 1}`;
// // //   const count = (await Fee.countDocuments({})) + 1;
// // //   const padded = String(count).padStart(4, "0");
// // //   return `${padded}//${academicYear}`;
// // // };
// // const generateReceiptNo = async () => {
// //   const now = new Date();
// //   const year = now.getFullYear();
// //   const month = now.getMonth(); // 0 = Jan, 3 = April

// //   let startYear, endYear;

// //   if (month >= 3) {
// //     // April to December
// //     startYear = year;
// //     endYear = year + 1;
// //   } else {
// //     // January to March
// //     startYear = year - 1;
// //     endYear = year;
// //   }

// //   const academicYear = `${startYear}-${endYear}`;
// //   const count = (await Fee.countDocuments({})) + 1;
// //   const padded = String(count).padStart(4, "0");

// //   return `${padded}//${academicYear}`;
// // };

// // exports.createFee = async (req, res) => {
// //   try {
// //     const receiptNo = await generateReceiptNo();
// //     const newFee = new Fee({ ...req.body, receiptNo });
// //     await newFee.save();
// //     res.status(201).json(newFee);
// //   } catch (error) {
// //     res.status(500).json({ message: "Error creating fee", error });
// //   }
// // };

// // exports.editFee = async (req, res) => {
// //   try {
// //     const fee = await Fee.findByIdAndUpdate(req.params.id, req.body, {
// //       new: true,
// //     });
// //     if (!fee) return res.status(404).json({ message: "Fee not found" });
// //     res.status(200).json(fee);
// //   } catch (error) {
// //     res.status(500).json({ message: "Error editing fee", error });
// //   }
// // };

// // exports.getAllFees = async (req, res) => {
// //   try {
// //     const fees = await Fee.find().sort({ createdAt: -1 });
// //     res.status(200).json(fees);
// //   } catch (error) {
// //     res.status(500).json({ message: "Error fetching fees", error });
// //   }
// // };
// // exports.deleteFee = async (req, res) => {
// //   try {
// //     const fee = await Fee.findById(req.params.id);
// //     if (!fee) return res.status(404).json({ message: "Fee not found" });

// //     // Extract number and academic year from receiptNo
// //     const [numberStr, academicYear] = fee.receiptNo.split("//");
// //     const deletedNumber = parseInt(numberStr);

// //     // Delete the target fee
// //     await fee.deleteOne();

// //     // Get all fees in the same academic year with higher receipt numbers
// //     const feesToUpdate = await Fee.find({
// //       receiptNo: { $regex: `^\\d{4}//${academicYear}$` },
// //     });

// //     // Filter and sort those with receiptNo > deleted
// //     const shiftedFees = feesToUpdate
// //       .map((f) => {
// //         const [num, year] = f.receiptNo.split("//");
// //         return {
// //           _id: f._id,
// //           num: parseInt(num),
// //           year,
// //         };
// //       })
// //       .filter((f) => f.num > deletedNumber && f.year === academicYear)
// //       .sort((a, b) => a.num - b.num); // Ascending order

// //     // Update each affected fee
// //     for (const f of shiftedFees) {
// //       const newNum = String(f.num - 1).padStart(4, "0");
// //       const newReceiptNo = `${newNum}//${academicYear}`;
// //       await Fee.findByIdAndUpdate(f._id, { receiptNo: newReceiptNo });
// //     }

// //     res.status(200).json({
// //       message: `Fee deleted and ${shiftedFees.length} receiptNo(s) updated`,
// //     });
// //   } catch (error) {
// //     console.error("Delete Fee Error:", error);
// //     res.status(500).json({ message: "Error deleting fee", error });
// //   }
// // };

// // exports.getFee = async (req, res) => {
// //   try {
// //     const fee = await Fee.findById(req.params.id);
// //     if (!fee) return res.status(404).json({ message: "Fee not found" });
// //     res.status(200).json(fee);
// //   } catch (error) {
// //     res.status(500).json({ message: "Error fetching fee", error });
// //   }
// // };

// // exports.getFeesForStudent = async (req, res) => {
// //   try {
// //     const fees = await Fee.find({ studentId: req.params.studentId }).sort({
// //       createdAt: -1,
// //     });
// //     res.status(200).json(fees);
// //   } catch (error) {
// //     res.status(500).json({ message: "Error fetching student fees", error });
// //   }
// // };

// // // Optional: Set current month/period globally
// // let currentPeriod = null;

// // exports.setCurrentPeriod = (req, res) => {
// //   const { period } = req.body;
// //   if (!period) return res.status(400).json({ message: "Period is required" });
// //   currentPeriod = period;
// //   res.status(200).json({ message: `Current period set to ${period}` });
// // };

// // exports.getCurrentPeriod = (req, res) => {
// //   res.status(200).json({ period: currentPeriod });
// // };
// const Fee = require("../models/fee");

// // Generate auto-incremented receipt number based on academic year
// // const generateReceiptNo = async () => {
// //   const currentYear = new Date().getFullYear();
// //   const academicYear = `${currentYear}-${currentYear + 1}`;
// //   const count = (await Fee.countDocuments({})) + 1;
// //   const padded = String(count).padStart(4, "0");
// //   return `${padded}//${academicYear}`;
// // };
// const generateReceiptNo = async () => {
//   const now = new Date();
//   const year = now.getFullYear();
//   const month = now.getMonth(); // 0 = Jan, 3 = April

//   let startYear, endYear;

//   if (month >= 3) {
//     // April to December
//     startYear = year;
//     endYear = year + 1;
//   } else {
//     // January to March
//     startYear = year - 1;
//     endYear = year;
//   }

//   const academicYear = `${startYear}-${endYear}`;
//   const count = (await Fee.countDocuments({})) + 1;
//   const padded = String(count).padStart(4, "0");

//   return `${padded}//${academicYear}`;
// };

// exports.createFee = async (req, res) => {
//   try {
//     const receiptNo = await generateReceiptNo();
//     const newFee = new Fee({ ...req.body, receiptNo });
//     await newFee.save();
//     res.status(201).json(newFee);
//   } catch (error) {
//     res.status(500).json({ message: "Error creating fee", error });
//   }
// };

// exports.editFee = async (req, res) => {
//   try {
//     const fee = await Fee.findByIdAndUpdate(req.params.id, req.body, {
//       new: true,
//     });
//     if (!fee) return res.status(404).json({ message: "Fee not found" });
//     res.status(200).json(fee);
//   } catch (error) {
//     res.status(500).json({ message: "Error editing fee", error });
//   }
// };

// exports.getAllFees = async (req, res) => {
//   try {
//     const fees = await Fee.find().sort({ createdAt: -1 });
//     res.status(200).json(fees);
//   } catch (error) {
//     res.status(500).json({ message: "Error fetching fees", error });
//   }
// };
// exports.deleteFee = async (req, res) => {
//   try {
//     const fee = await Fee.findById(req.params.id);
//     if (!fee) return res.status(404).json({ message: "Fee not found" });

//     // Extract number and academic year from receiptNo
//     const [numberStr, academicYear] = fee.receiptNo.split("//");
//     const deletedNumber = parseInt(numberStr);

//     // Delete the target fee
//     await fee.deleteOne();

//     // Get all fees in the same academic year with higher receipt numbers
//     const feesToUpdate = await Fee.find({
//       receiptNo: { $regex: `^\\d{4}//${academicYear}$` },
//     });

//     // Filter and sort those with receiptNo > deleted
//     const shiftedFees = feesToUpdate
//       .map((f) => {
//         const [num, year] = f.receiptNo.split("//");
//         return {
//           _id: f._id,
//           num: parseInt(num),
//           year,
//         };
//       })
//       .filter((f) => f.num > deletedNumber && f.year === academicYear)
//       .sort((a, b) => a.num - b.num); // Ascending order

//     // Update each affected fee
//     for (const f of shiftedFees) {
//       const newNum = String(f.num - 1).padStart(4, "0");
//       const newReceiptNo = `${newNum}//${academicYear}`;
//       await Fee.findByIdAndUpdate(f._id, { receiptNo: newReceiptNo });
//     }

//     res.status(200).json({
//       message: `Fee deleted and ${shiftedFees.length} receiptNo(s) updated`,
//     });
//   } catch (error) {
//     console.error("Delete Fee Error:", error);
//     res.status(500).json({ message: "Error deleting fee", error });
//   }
// };

// exports.getFee = async (req, res) => {
//   try {
//     const fee = await Fee.findById(req.params.id);
//     if (!fee) return res.status(404).json({ message: "Fee not found" });
//     res.status(200).json(fee);
//   } catch (error) {
//     res.status(500).json({ message: "Error fetching fee", error });
//   }
// };

// exports.getFeesForStudent = async (req, res) => {
//   try {
//     const fees = await Fee.find({ studentId: req.params.studentId }).sort({
//       createdAt: -1,
//     });
//     res.status(200).json(fees);
//   } catch (error) {
//     res.status(500).json({ message: "Error fetching student fees", error });
//   }
// };

// // Optional: Set current month/period globally
// let currentPeriod = null;

// exports.setCurrentPeriod = (req, res) => {
//   const { period } = req.body;
//   if (!period) return res.status(400).json({ message: "Period is required" });
//   currentPeriod = period;
//   res.status(200).json({ message: `Current period set to ${period}` });
// };

// exports.getCurrentPeriod = (req, res) => {
//   res.status(200).json({ period: currentPeriod });
// };
const Fee = require("../models/fee");

// Generate auto-incremented receipt number based on academic year
// const generateReceiptNo = async () => {
//   const currentYear = new Date().getFullYear();
//   const academicYear = `${currentYear}-${currentYear + 1}`;
//   const count = (await Fee.countDocuments({})) + 1;
//   const padded = String(count).padStart(4, "0");
//   return `${padded}//${academicYear}`;
// };
const generateReceiptNo = async () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0 = Jan, 3 = April

  let startYear, endYear;

  if (month >= 3) {
    // April to December
    startYear = year;
    endYear = year + 1;
  } else {
    // January to March
    startYear = year - 1;
    endYear = year;
  }

  const academicYear = `${startYear}-${endYear}`;
  const count = (await Fee.countDocuments({
    receiptNo: { $regex: `//${academicYear}$` },
  })) + 1;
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

exports.getAllFees = async (req, res) => {
  try {
    const fees = await Fee.find().sort({ createdAt: -1 });
    res.status(200).json(fees);
  } catch (error) {
    res.status(500).json({ message: "Error fetching fees", error });
  }
};
exports.deleteFee = async (req, res) => {
  try {
    const fee = await Fee.findById(req.params.id);
    if (!fee) return res.status(404).json({ message: "Fee not found" });

    // Extract number and academic year from receiptNo
    const [numberStr, academicYear] = fee.receiptNo.split("//");
    const deletedNumber = parseInt(numberStr);

    // Delete the target fee
    await fee.deleteOne();

    // Get all fees in the same academic year with higher receipt numbers
    const feesToUpdate = await Fee.find({
      receiptNo: { $regex: `^\\d{4}//${academicYear}$` },
    });

    // Filter and sort those with receiptNo > deleted
    const shiftedFees = feesToUpdate
      .map((f) => {
        const [num, year] = f.receiptNo.split("//");
        return {
          _id: f._id,
          num: parseInt(num),
          year,
        };
      })
      .filter((f) => f.num > deletedNumber && f.year === academicYear)
      .sort((a, b) => a.num - b.num); // Ascending order

    // Update each affected fee
    for (const f of shiftedFees) {
      const newNum = String(f.num - 1).padStart(4, "0");
      const newReceiptNo = `${newNum}//${academicYear}`;
      await Fee.findByIdAndUpdate(f._id, { receiptNo: newReceiptNo });
    }

    res.status(200).json({
      message: `Fee deleted and ${shiftedFees.length} receiptNo(s) updated`,
    });
  } catch (error) {
    console.error("Delete Fee Error:", error);
    res.status(500).json({ message: "Error deleting fee", error });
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