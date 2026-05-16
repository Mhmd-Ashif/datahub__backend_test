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
//   const count =
//     (await Fee.countDocuments({
//       receiptNo: { $regex: `//${academicYear}$` },
//     })) + 1;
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
  const count =
    (await Fee.countDocuments({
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

// ─────────────────────────────────────────────────────────────────────────────
// NEW: Get next pending period for a specific student
// Returns the next month after their most recently paid period.
// Used by FeeReceiptForm to auto-populate the Period field.
// ─────────────────────────────────────────────────────────────────────────────
exports.getPendingPeriodForStudent = async (req, res) => {
  try {
    const MONTH_NAMES = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    // Helper: parse "Month YYYY" → { month: 0-11, year }
    const parsePeriod = (periodStr) => {
      if (!periodStr) return null;
      const parts = periodStr.trim().split(" ");
      if (parts.length !== 2) return null;
      const month = MONTH_NAMES.indexOf(parts[0]);
      const year = parseInt(parts[1], 10);
      if (month === -1 || isNaN(year)) return null;
      return { month, year };
    };

    // Helper: add one month
    const nextMonth = ({ month, year }) => {
      if (month === 11) return { month: 0, year: year + 1 };
      return { month: month + 1, year };
    };

    // Helper: format back to "Month YYYY"
    const formatPeriod = ({ month, year }) => `${MONTH_NAMES[month]} ${year}`;

    const fees = await Fee.find({ studentId: req.params.studentId }).sort({
      createdAt: -1,
    });

    if (fees.length === 0) {
      // No fees at all — default to current month
      const now = new Date();
      return res.status(200).json({
        pendingPeriod: formatPeriod({
          month: now.getMonth(),
          year: now.getFullYear(),
        }),
        lastPaidPeriod: null,
        hasHistory: false,
      });
    }

    // Find the most recently paid period by comparing parsed dates
    let latestParsed = null;
    for (const fee of fees) {
      const parsed = parsePeriod(fee.period);
      if (!parsed) continue;
      if (
        !latestParsed ||
        parsed.year > latestParsed.year ||
        (parsed.year === latestParsed.year && parsed.month > latestParsed.month)
      ) {
        latestParsed = parsed;
      }
    }

    if (!latestParsed) {
      const now = new Date();
      return res.status(200).json({
        pendingPeriod: formatPeriod({
          month: now.getMonth(),
          year: now.getFullYear(),
        }),
        lastPaidPeriod: null,
        hasHistory: false,
      });
    }

    const pending = nextMonth(latestParsed);
    res.status(200).json({
      pendingPeriod: formatPeriod(pending),
      lastPaidPeriod: formatPeriod(latestParsed),
      hasHistory: true,
    });
  } catch (error) {
    console.error("Get Pending Period Error:", error);
    res.status(500).json({ message: "Error computing pending period", error });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// NEW: Fee Pending Statement
// Accepts a list of active students from the request body (or fetches via
// Student model if available), then for each student computes:
//   - lastPaidPeriod
//   - pendingMonths  (array of "Month YYYY" strings from the month after
//                    lastPaidPeriod up to and including the current month)
// Query param ?upToMonth=May 2025 lets the caller override "current month".
// ─────────────────────────────────────────────────────────────────────────────
exports.getPendingFeeStatement = async (req, res) => {
  try {
    const MONTH_NAMES = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    const parsePeriod = (periodStr) => {
      if (!periodStr) return null;
      const parts = periodStr.trim().split(" ");
      if (parts.length !== 2) return null;
      const month = MONTH_NAMES.indexOf(parts[0]);
      const year = parseInt(parts[1], 10);
      if (month === -1 || isNaN(year)) return null;
      return { month, year };
    };

    const formatPeriod = ({ month, year }) => `${MONTH_NAMES[month]} ${year}`;

    // Determine the "up-to" boundary (inclusive)
    let upTo;
    if (req.query.upToMonth) {
      upTo = parsePeriod(req.query.upToMonth);
    }
    if (!upTo) {
      const now = new Date();
      upTo = { month: now.getMonth(), year: now.getFullYear() };
    }

    // Collect all fees grouped by studentId
    const allFees = await Fee.find({}).lean();
    const feesByStudent = {};
    for (const fee of allFees) {
      const sid = fee.studentId.toString();
      if (!feesByStudent[sid]) feesByStudent[sid] = [];
      feesByStudent[sid].push(fee);
    }

    // Determine the list of students to process.
    // The client sends { students: [{_id, name, registerNo, fathersName, ...}] }
    // in the POST body. This avoids a direct dependency on the Student model here.
    const { students } = req.body;
    if (!students || !Array.isArray(students)) {
      return res
        .status(400)
        .json({ message: "students array is required in body" });
    }

    const statement = students.map((student) => {
      const sid = student._id.toString();
      const studentFees = feesByStudent[sid] || [];

      // Find latest paid period
      let latestParsed = null;
      for (const fee of studentFees) {
        const parsed = parsePeriod(fee.period);
        if (!parsed) continue;
        if (
          !latestParsed ||
          parsed.year > latestParsed.year ||
          (parsed.year === latestParsed.year &&
            parsed.month > latestParsed.month)
        ) {
          latestParsed = parsed;
        }
      }

      // Build pending months list from (lastPaid + 1) → upTo
      const pendingMonths = [];
      let cursor;

      if (!latestParsed) {
        // No payment history — treat admission month or start of academic year
        // as the first pending month. We'll leave this to the client to handle;
        // just return null for lastPaidPeriod and all months up to upTo as pending.
        // For a manageable list we cap at 24 months back.
        cursor = { month: upTo.month, year: upTo.year - 2 };
      } else {
        // Start from the month after the last paid period
        cursor =
          latestParsed.month === 11
            ? { month: 0, year: latestParsed.year + 1 }
            : { month: latestParsed.month + 1, year: latestParsed.year };
      }

      // Collect months from cursor up to and including upTo
      while (
        cursor.year < upTo.year ||
        (cursor.year === upTo.year && cursor.month <= upTo.month)
      ) {
        pendingMonths.push(formatPeriod(cursor));
        if (cursor.month === 11) {
          cursor = { month: 0, year: cursor.year + 1 };
        } else {
          cursor = { month: cursor.month + 1, year: cursor.year };
        }
      }

      return {
        studentId: sid,
        studentName: student.name,
        registerNo: student.registerNo,
        fathersName: student.fathersName || "",
        mothersName: student.mothersName || "",
        lastPaidPeriod: latestParsed ? formatPeriod(latestParsed) : null,
        lastPaidDate:
          studentFees.length > 0
            ? studentFees.reduce((latest, f) =>
                new Date(f.date) > new Date(latest.date) ? f : latest,
              ).date
            : null,
        pendingMonths,
        pendingCount: pendingMonths.length,
        totalPaid: studentFees.reduce((sum, f) => sum + (f.amount || 0), 0),
      };
    });

    // Only return students who actually have pending months
    const pendingStudents = statement.filter((s) => s.pendingCount > 0);

    res.status(200).json({
      upToMonth: formatPeriod(upTo),
      statement: pendingStudents,
    });
  } catch (error) {
    console.error("Pending Fee Statement Error:", error);
    res
      .status(500)
      .json({ message: "Error generating pending fee statement", error });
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
