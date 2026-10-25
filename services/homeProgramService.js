// const { HomeProgram } = require("../models/models");

// async function createHomeProgram(data) {
//   console.log("this is data");
//   console.log(data);
//   const homeProgram = new HomeProgram(data);
//   return await homeProgram.save();
// }

// async function getAllHomePrograms() {
//   return await HomeProgram.find();
// }

// async function getSpecificProgram(id) {
//   return await HomeProgram.findById(id);
// }

// async function getHomeProgramsByStudent(studentId) {
//   const data = await HomeProgram.find({ studentReference: studentId }).populate(
//     "staffReference studentReference",
//   );
//   return data;
// }

// async function updateHomeProgram(id, exercises, updatedBy) {
//   const update = { exercises };
//   console.log("[updateHomeProgram] id:", id, "updatedBy:", updatedBy);

//   if (updatedBy === "parent") {
//     const current = await HomeProgram.findById(id).select(
//       "parentStatus noOfDays parentStartedAt",
//     );
//     if (!current) return null;

//     const next = computeParentStatus(exercises, current.noOfDays);
//     console.log(
//       "[updateHomeProgram] current:",
//       current.parentStatus,
//       "computed:",
//       next,
//       "noOfDays:",
//       current.noOfDays,
//     );

//     // never downgrade a program the parent already marked as completed
//     if (current.parentStatus !== "completed" && next !== "not_started") {
//       update.parentStatus = next;
//       if (!current.parentStartedAt) update.parentStartedAt = new Date();
//       if (next === "completed") update.parentCompletedAt = new Date();
//     }
//   }

//   const saved = await HomeProgram.findByIdAndUpdate(
//     id,
//     { $set: update },
//     { new: true },
//   );
//   console.log("[updateHomeProgram] saved parentStatus:", saved?.parentStatus);
//   return saved;
// }

// // async function updateHomeProgramFull(id, data) {
// //   const updatedHomeProgramF = await HomeProgram.findByIdAndUpdate(
// //     id,
// //     { $set: data },
// //     { new: true }
// //   );
// //   return updatedHomeProgramF;
// // }

// // async function updateHomeProgramFull(id, data) {
// //   // Check if noOfDays, startDate, or endDate has changed
// //   if (data.noOfDays || data.startDate || data.endDate) {
// //     // Fetch the current program to compare or use its data
// //     const currentProgram = await HomeProgram.findById(id);

// //     // If noOfDays, startDate, or endDate changed, update repetitions for all exercises
// //     if (
// //       data.noOfDays !== currentProgram.noOfDays ||
// //       data.startDate !== currentProgram.startDate ||
// //       data.endDate !== currentProgram.endDate
// //     ) {
// //       // Calculate new repetition dates based on the new parameters
// //       const noOfDays = data.noOfDays || currentProgram.noOfDays;
// //       const startDate = data.startDate || currentProgram.startDate;

// //       // If exercises exist in the incoming data, update them
// //       if (data.exercises && data.exercises.length > 0) {
// //         // Create updated exercises array with new repetition dates
// //         data.exercises = data.exercises.map((exercise) => {
// //           // Generate new repetition array
// //           const repetitions = [];
// //           const start = new Date(startDate);

// //           for (let i = 0; i < parseInt(noOfDays); i++) {
// //             const date = new Date(start);
// //             date.setDate(date.getDate() + i);
// //             repetitions.push({
// //               date: date.toISOString(),
// //               completed: false,
// //               feedback: "",
// //             });
// //           }

// //           // Transfer completion status and feedback from existing repetitions if possible
// //           if (currentProgram.exercises) {
// //             const existingExercise = currentProgram.exercises.find(
// //               (ex) =>
// //                 ex._id &&
// //                 exercise._id &&
// //                 ex._id.toString() === exercise._id.toString()
// //             );

// //             if (existingExercise && existingExercise.repetitions) {
// //               repetitions.forEach((rep, index) => {
// //                 const matchingRep = existingExercise.repetitions.find(
// //                   (oldRep) =>
// //                     new Date(oldRep.date).toDateString() ===
// //                     new Date(rep.date).toDateString()
// //                 );

// //                 if (matchingRep) {
// //                   repetitions[index].completed = matchingRep.completed;
// //                   repetitions[index].feedback = matchingRep.feedback;
// //                   if (matchingRep._id) {
// //                     repetitions[index]._id = matchingRep._id;
// //                   }
// //                 }
// //               });
// //             }
// //           }

// //           return {
// //             ...exercise,
// //             repetitions,
// //           };
// //         });
// //       } else if (currentProgram.exercises) {
// //         // If no exercises in incoming data, update the current program's exercises
// //         data.exercises = currentProgram.exercises.map((exercise) => {
// //           // Generate new repetition array
// //           const repetitions = [];
// //           const start = new Date(startDate);

// //           for (let i = 0; i < parseInt(noOfDays); i++) {
// //             const date = new Date(start);
// //             date.setDate(date.getDate() + i);
// //             repetitions.push({
// //               date: date.toISOString(),
// //               completed: false,
// //               feedback: "",
// //             });
// //           }

// //           // Transfer completion status and feedback from existing repetitions where dates match
// //           if (exercise.repetitions) {
// //             repetitions.forEach((rep, index) => {
// //               const matchingRep = exercise.repetitions.find(
// //                 (oldRep) =>
// //                   new Date(oldRep.date).toDateString() ===
// //                   new Date(rep.date).toDateString()
// //               );

// //               if (matchingRep) {
// //                 repetitions[index].completed = matchingRep.completed;
// //                 repetitions[index].feedback = matchingRep.feedback;
// //                 if (matchingRep._id) {
// //                   repetitions[index]._id = matchingRep._id;
// //                 }
// //               }
// //             });
// //           }

// //           return {
// //             ...exercise,
// //             repetitions,
// //           };
// //         });
// //       }
// //     }
// //   }

// // async function updateHomeProgramFull(id, data) {
// //   // Check if noOfDays, startDate, or endDate has changed
// //   if (data.noOfDays || data.startDate || data.endDate) {
// //     // Fetch the current program to compare or use its data
// //     const currentProgram = await HomeProgram.findById(id);

// //     // If noOfDays, startDate, or endDate changed, update repetitions for all exercises
// //     if (
// //       data.noOfDays !== currentProgram.noOfDays ||
// //       data.startDate !== currentProgram.startDate ||
// //       data.endDate !== currentProgram.endDate
// //     ) {
// //       // Calculate new repetition dates based on the new parameters
// //       const noOfDays = data.noOfDays || currentProgram.noOfDays;
// //       const startDate = data.startDate || currentProgram.startDate;

// //       // If exercises exist in the incoming data, update them
// //       if (data.exercises && data.exercises.length > 0) {
// //         // Create updated exercises array with new repetition dates
// //         data.exercises = data.exercises.map((exercise) => {
// //           console.log("if cond");
// //           console.log(exercise);
// //           // Generate new repetition array
// //           const repetitions = [];
// //           const start = new Date(startDate);

// //           for (let i = 0; i < parseInt(noOfDays); i++) {
// //             const date = new Date(start);
// //             date.setDate(date.getDate() + i);
// //             repetitions.push({
// //               date: date.toISOString(),
// //               completed: false,
// //               feedback: "",
// //               color: "", // Add default empty color attribute
// //             });
// //           }

// //           // Transfer completion status, feedback, and color from existing repetitions if possible
// //           if (currentProgram.exercises) {
// //             const existingExercise = currentProgram.exercises.find(
// //               (ex) =>
// //                 ex._id &&
// //                 exercise._id &&
// //                 ex._id.toString() === exercise._id.toString()
// //             );

// //             if (existingExercise && existingExercise.repetitions) {
// //               repetitions.forEach((rep, index) => {
// //                 const matchingRep = existingExercise.repetitions.find(
// //                   (oldRep) =>
// //                     new Date(oldRep.date).toDateString() ===
// //                     new Date(rep.date).toDateString()
// //                 );

// //                 if (matchingRep) {
// //                   repetitions[index].completed = matchingRep.completed;
// //                   repetitions[index].feedback = matchingRep.feedback;
// //                   // Transfer color if it exists
// //                   if (matchingRep.color !== undefined) {
// //                     repetitions[index].color = matchingRep.color;
// //                   }
// //                   if (matchingRep._id) {
// //                     repetitions[index]._id = matchingRep._id;
// //                   }
// //                 }
// //               });
// //             }
// //           }

// //           return {
// //             ...exercise,
// //             repetitions,
// //           };
// //         });
// //       } else if (currentProgram.exercises) {
// //         // If no exercises in incoming data, update the current program's exercises
// //         data.exercises = currentProgram.exercises.map((exercise) => {
// //           console.log("else if");
// //           console.log(exercise);
// //           // Generate new repetition array
// //           const repetitions = [];
// //           const start = new Date(startDate);

// //           for (let i = 0; i < parseInt(noOfDays); i++) {
// //             const date = new Date(start);
// //             date.setDate(date.getDate() + i);
// //             repetitions.push({
// //               date: date.toISOString(),
// //               completed: false,
// //               feedback: "",
// //               color: "", // Add default empty color attribute
// //             });
// //           }

// //           // Transfer completion status, feedback, and color from existing repetitions where dates match
// //           if (exercise.repetitions) {
// //             repetitions.forEach((rep, index) => {
// //               const matchingRep = exercise.repetitions.find(
// //                 (oldRep) =>
// //                   new Date(oldRep.date).toDateString() ===
// //                   new Date(rep.date).toDateString()
// //               );

// //               if (matchingRep) {
// //                 repetitions[index].completed = matchingRep.completed;
// //                 repetitions[index].feedback = matchingRep.feedback;
// //                 // Transfer color if it exists
// //                 if (matchingRep.color !== undefined) {
// //                   repetitions[index].color = matchingRep.color;
// //                 }
// //                 if (matchingRep._id) {
// //                   repetitions[index]._id = matchingRep._id;
// //                 }
// //               }
// //             });
// //           }

// //           return {
// //             ...exercise,
// //             repetitions,
// //           };
// //         });
// //       }
// //     }
// //   }

// //   // Update the program with all the changes

// //   // Update the program with all the changes
// //   const updatedHomeProgramF = await HomeProgram.findByIdAndUpdate(
// //     id,
// //     { $set: data },
// //     { new: true }
// //   );

// //   return updatedHomeProgramF;
// // }

// async function updateHomeProgramFull(id, data) {
//   // Check if noOfDays, startDate, or endDate has changed
//   if (data.noOfDays || data.startDate || data.endDate) {
//     // Fetch the current program to compare or use its data
//     const currentProgram = await HomeProgram.findById(id);

//     // If noOfDays, startDate, or endDate changed, update repetitions for all exercises
//     if (
//       data.noOfDays !== currentProgram.noOfDays ||
//       data.startDate !== currentProgram.startDate ||
//       data.endDate !== currentProgram.endDate
//     ) {
//       // Calculate new repetition dates based on the new parameters
//       const noOfDays = data.noOfDays || currentProgram.noOfDays;
//       const startDate = data.startDate || currentProgram.startDate;

//       // If exercises exist in the incoming data, update them
//       if (data.exercises && data.exercises.length > 0) {
//         // Create updated exercises array with new repetition dates
//         data.exercises = data.exercises.map((exercise) => {
//           console.log("if cond");
//           console.log(exercise);
//           // Generate new repetition array
//           const repetitions = [];
//           const start = new Date(startDate);

//           for (let i = 0; i < parseInt(noOfDays); i++) {
//             const date = new Date(start);
//             date.setDate(date.getDate() + i);
//             repetitions.push({
//               date: date.toISOString(),
//               completed: false,
//               feedback: "",
//               color: "", // Add default empty color attribute
//             });
//           }

//           // Transfer data from existing repetitions if possible
//           if (currentProgram.exercises) {
//             const existingExercise = currentProgram.exercises.find(
//               (ex) =>
//                 ex._id &&
//                 exercise._id &&
//                 ex._id.toString() === exercise._id.toString(),
//             );

//             if (existingExercise && existingExercise.repetitions) {
//               // Preserve data based on day index rather than exact date matching
//               for (let i = 0; i < repetitions.length; i++) {
//                 // If there's data for this day index in the old repetitions, keep it
//                 if (i < existingExercise.repetitions.length) {
//                   const oldRep = existingExercise.repetitions[i];
//                   if (oldRep) {
//                     repetitions[i].completed = oldRep.completed;
//                     repetitions[i].feedback = oldRep.feedback;
//                     // Transfer color if it exists
//                     if (oldRep.color !== undefined) {
//                       repetitions[i].color = oldRep.color;
//                     }
//                     if (oldRep._id) {
//                       repetitions[i]._id = oldRep._id;
//                     }
//                   }
//                 }
//               }
//             }
//           }

//           return {
//             ...exercise,
//             repetitions,
//           };
//         });
//       } else if (currentProgram.exercises) {
//         // If no exercises in incoming data, update the current program's exercises
//         data.exercises = currentProgram.exercises.map((exercise) => {
//           console.log("else if");
//           console.log(exercise);
//           // Generate new repetition array
//           const repetitions = [];
//           const start = new Date(startDate);

//           for (let i = 0; i < parseInt(noOfDays); i++) {
//             const date = new Date(start);
//             date.setDate(date.getDate() + i);
//             repetitions.push({
//               date: date.toISOString(),
//               completed: false,
//               feedback: "",
//               color: "", // Add default empty color attribute
//             });
//           }

//           // Preserve data based on day index rather than exact date matching
//           if (exercise.repetitions) {
//             for (let i = 0; i < repetitions.length; i++) {
//               // If there's data for this day index in the old repetitions, keep it
//               if (i < exercise.repetitions.length) {
//                 const oldRep = exercise.repetitions[i];
//                 if (oldRep) {
//                   repetitions[i].completed = oldRep.completed;
//                   repetitions[i].feedback = oldRep.feedback;
//                   // Transfer color if it exists
//                   if (oldRep.color !== undefined) {
//                     repetitions[i].color = oldRep.color;
//                   }
//                   if (oldRep._id) {
//                     repetitions[i]._id = oldRep._id;
//                   }
//                 }
//               }
//             }
//           }

//           return {
//             ...exercise,
//             repetitions,
//           };
//         });
//       }
//     }
//   }

//   // Update the document with the modified data
//   const updatedProgram = await HomeProgram.findByIdAndUpdate(
//     id,
//     { $set: data },
//     { new: true },
//   );

//   return updatedProgram;
// }

// async function updateHomeProgramReview(id, data) {
//   const { review, reply, remarks } = data;
//   console.log(review, reply, remarks);
//   let updatedHomeProgram;
//   if (review) {
//     updatedHomeProgram = await HomeProgram.findByIdAndUpdate(
//       id,
//       { review },
//       { new: true },
//     );
//   } else if (reply) {
//     updatedHomeProgram = await HomeProgram.findByIdAndUpdate(
//       id,
//       { reply },
//       { new: true },
//     );
//   } else {
//     updateHomeProgram = await HomeProgram.findByIdAndUpdate(
//       id,
//       { remarks },
//       { new: true },
//     );
//   }

//   return updatedHomeProgram;
// }

// async function deleteHomeProgram(id) {
//   return await HomeProgram.findByIdAndDelete(id);
// }

// module.exports = {
//   createHomeProgram,
//   getAllHomePrograms,
//   getHomeProgramsByStudent,
//   updateHomeProgram,
//   updateHomeProgramReview,
//   deleteHomeProgram,
//   getSpecificProgram,
//   updateHomeProgramFull,
// };
const { HomeProgram } = require("../models/models");

const PARENT_STATUSES = ["not_started", "in_progress", "completed"];

// A cell counts as "filled" if it is ticked complete or has feedback text
function isFilled(rep) {
  return (
    !!rep && (rep.completed === true || (rep.feedback || "").trim() !== "")
  );
}

// not_started -> nothing filled, in_progress -> some filled, completed -> every cell filled
function computeParentStatus(exercises = [], noOfDays = 0) {
  let filled = 0;
  let total = 0;
  for (const ex of exercises) {
    for (let i = 0; i < Number(noOfDays); i++) {
      total++;
      if (isFilled(ex.repetitions?.[i])) filled++;
    }
  }
  if (filled === 0) return "not_started";
  if (total > 0 && filled === total) return "completed";
  return "in_progress";
}

async function createHomeProgram(data) {
  const homeProgram = new HomeProgram(data);
  return await homeProgram.save();
}

async function getAllHomePrograms() {
  return await HomeProgram.find();
}

async function getSpecificProgram(id) {
  return await HomeProgram.findById(id);
}

async function getHomeProgramsByStudent(studentId) {
  return await HomeProgram.find({ studentReference: studentId }).populate(
    "staffReference studentReference",
  );
}

// Saves cell edits. When the edit comes from the parent, the status is updated too.
async function updateHomeProgram(id, exercises, updatedBy) {
  const update = { exercises };

  if (updatedBy === "parent") {
    const current = await HomeProgram.findById(id).select(
      "parentStatus noOfDays parentStartedAt",
    );
    if (!current) return null;

    const next = computeParentStatus(exercises, current.noOfDays);

    // never downgrade a program the parent already marked as completed
    if (current.parentStatus !== "completed" && next !== "not_started") {
      update.parentStatus = next;
      if (!current.parentStartedAt) update.parentStartedAt = new Date();
      if (next === "completed") update.parentCompletedAt = new Date();
    }
  }

  return await HomeProgram.findByIdAndUpdate(
    id,
    { $set: update },
    { new: true },
  );
}

async function updateHomeProgramFull(id, data) {
  if (data.noOfDays || data.startDate || data.endDate) {
    const currentProgram = await HomeProgram.findById(id);

    if (
      data.noOfDays !== currentProgram.noOfDays ||
      data.startDate !== currentProgram.startDate ||
      data.endDate !== currentProgram.endDate
    ) {
      const noOfDays = data.noOfDays || currentProgram.noOfDays;
      const startDate = data.startDate || currentProgram.startDate;

      const rebuild = (exercise, oldExercise) => {
        const repetitions = [];
        const start = new Date(startDate);

        for (let i = 0; i < parseInt(noOfDays); i++) {
          const date = new Date(start);
          date.setDate(date.getDate() + i);
          repetitions.push({
            date: date.toISOString(),
            completed: false,
            feedback: "",
            color: "",
          });
        }

        // keep old data by day index
        if (oldExercise?.repetitions) {
          for (let i = 0; i < repetitions.length; i++) {
            const oldRep = oldExercise.repetitions[i];
            if (!oldRep) continue;
            repetitions[i].completed = oldRep.completed;
            repetitions[i].feedback = oldRep.feedback;
            if (oldRep.color !== undefined) repetitions[i].color = oldRep.color;
            if (oldRep._id) repetitions[i]._id = oldRep._id;
          }
        }

        return { ...exercise, repetitions };
      };

      if (data.exercises && data.exercises.length > 0) {
        data.exercises = data.exercises.map((exercise) => {
          const existing = currentProgram.exercises?.find(
            (ex) =>
              ex._id &&
              exercise._id &&
              ex._id.toString() === exercise._id.toString(),
          );
          return rebuild(exercise, existing);
        });
      } else if (currentProgram.exercises) {
        data.exercises = currentProgram.exercises.map((exercise) =>
          rebuild(exercise.toObject ? exercise.toObject() : exercise, exercise),
        );
      }
    }
  }

  // never let the editing form overwrite parent progress
  delete data.parentStatus;
  delete data.parentStartedAt;
  delete data.parentCompletedAt;

  return await HomeProgram.findByIdAndUpdate(id, { $set: data }, { new: true });
}

// review / reply / remarks / parentStatus
async function updateHomeProgramReview(id, data) {
  const { review, reply, remarks, parentStatus } = data;
  const update = {};

  if (review !== undefined) update.review = review;
  else if (reply !== undefined) update.reply = reply;
  else if (remarks !== undefined) update.remarks = remarks;

  if (parentStatus !== undefined) {
    if (!PARENT_STATUSES.includes(parentStatus)) {
      throw new Error("Invalid parentStatus");
    }
    update.parentStatus = parentStatus;
    if (parentStatus === "completed") update.parentCompletedAt = new Date();
    if (parentStatus === "in_progress") update.parentCompletedAt = null;
  }

  if (Object.keys(update).length === 0) {
    return await HomeProgram.findById(id);
  }

  // a reply from the parent also means they have started
  if (reply !== undefined && update.parentStatus === undefined) {
    const current = await HomeProgram.findById(id).select(
      "parentStatus parentStartedAt",
    );
    if (current && current.parentStatus === "not_started") {
      update.parentStatus = "in_progress";
      if (!current.parentStartedAt) update.parentStartedAt = new Date();
    }
  }

  return await HomeProgram.findByIdAndUpdate(
    id,
    { $set: update },
    { new: true },
  );
}

async function deleteHomeProgram(id) {
  return await HomeProgram.findByIdAndDelete(id);
}

module.exports = {
  createHomeProgram,
  getAllHomePrograms,
  getHomeProgramsByStudent,
  updateHomeProgram,
  updateHomeProgramReview,
  deleteHomeProgram,
  getSpecificProgram,
  updateHomeProgramFull,
};
