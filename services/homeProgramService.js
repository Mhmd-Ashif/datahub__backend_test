const { HomeProgram } = require("../models/models");

async function createHomeProgram(data) {
  console.log("this is data");
  console.log(data);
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
  const data = await HomeProgram.find({ studentReference: studentId }).populate(
    "staffReference studentReference"
  );
  return data;
}

async function updateHomeProgram(id, data) {
  const updatedHomeProgram = await HomeProgram.findByIdAndUpdate(
    id,
    { $set: { exercises: data } },
    { new: true }
  );

  return updatedHomeProgram;
}

// async function updateHomeProgramFull(id, data) {
//   const updatedHomeProgramF = await HomeProgram.findByIdAndUpdate(
//     id,
//     { $set: data },
//     { new: true }
//   );
//   return updatedHomeProgramF;
// }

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
//             });
//           }

//           // Transfer completion status and feedback from existing repetitions if possible
//           if (currentProgram.exercises) {
//             const existingExercise = currentProgram.exercises.find(
//               (ex) =>
//                 ex._id &&
//                 exercise._id &&
//                 ex._id.toString() === exercise._id.toString()
//             );

//             if (existingExercise && existingExercise.repetitions) {
//               repetitions.forEach((rep, index) => {
//                 const matchingRep = existingExercise.repetitions.find(
//                   (oldRep) =>
//                     new Date(oldRep.date).toDateString() ===
//                     new Date(rep.date).toDateString()
//                 );

//                 if (matchingRep) {
//                   repetitions[index].completed = matchingRep.completed;
//                   repetitions[index].feedback = matchingRep.feedback;
//                   if (matchingRep._id) {
//                     repetitions[index]._id = matchingRep._id;
//                   }
//                 }
//               });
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
//             });
//           }

//           // Transfer completion status and feedback from existing repetitions where dates match
//           if (exercise.repetitions) {
//             repetitions.forEach((rep, index) => {
//               const matchingRep = exercise.repetitions.find(
//                 (oldRep) =>
//                   new Date(oldRep.date).toDateString() ===
//                   new Date(rep.date).toDateString()
//               );

//               if (matchingRep) {
//                 repetitions[index].completed = matchingRep.completed;
//                 repetitions[index].feedback = matchingRep.feedback;
//                 if (matchingRep._id) {
//                   repetitions[index]._id = matchingRep._id;
//                 }
//               }
//             });
//           }

//           return {
//             ...exercise,
//             repetitions,
//           };
//         });
//       }
//     }
//   }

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

//           // Transfer completion status, feedback, and color from existing repetitions if possible
//           if (currentProgram.exercises) {
//             const existingExercise = currentProgram.exercises.find(
//               (ex) =>
//                 ex._id &&
//                 exercise._id &&
//                 ex._id.toString() === exercise._id.toString()
//             );

//             if (existingExercise && existingExercise.repetitions) {
//               repetitions.forEach((rep, index) => {
//                 const matchingRep = existingExercise.repetitions.find(
//                   (oldRep) =>
//                     new Date(oldRep.date).toDateString() ===
//                     new Date(rep.date).toDateString()
//                 );

//                 if (matchingRep) {
//                   repetitions[index].completed = matchingRep.completed;
//                   repetitions[index].feedback = matchingRep.feedback;
//                   // Transfer color if it exists
//                   if (matchingRep.color !== undefined) {
//                     repetitions[index].color = matchingRep.color;
//                   }
//                   if (matchingRep._id) {
//                     repetitions[index]._id = matchingRep._id;
//                   }
//                 }
//               });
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

//           // Transfer completion status, feedback, and color from existing repetitions where dates match
//           if (exercise.repetitions) {
//             repetitions.forEach((rep, index) => {
//               const matchingRep = exercise.repetitions.find(
//                 (oldRep) =>
//                   new Date(oldRep.date).toDateString() ===
//                   new Date(rep.date).toDateString()
//               );

//               if (matchingRep) {
//                 repetitions[index].completed = matchingRep.completed;
//                 repetitions[index].feedback = matchingRep.feedback;
//                 // Transfer color if it exists
//                 if (matchingRep.color !== undefined) {
//                   repetitions[index].color = matchingRep.color;
//                 }
//                 if (matchingRep._id) {
//                   repetitions[index]._id = matchingRep._id;
//                 }
//               }
//             });
//           }

//           return {
//             ...exercise,
//             repetitions,
//           };
//         });
//       }
//     }
//   }

//   // Update the program with all the changes

//   // Update the program with all the changes
//   const updatedHomeProgramF = await HomeProgram.findByIdAndUpdate(
//     id,
//     { $set: data },
//     { new: true }
//   );

//   return updatedHomeProgramF;
// }

async function updateHomeProgramFull(id, data) {
  // Check if noOfDays, startDate, or endDate has changed
  if (data.noOfDays || data.startDate || data.endDate) {
    // Fetch the current program to compare or use its data
    const currentProgram = await HomeProgram.findById(id);

    // If noOfDays, startDate, or endDate changed, update repetitions for all exercises
    if (
      data.noOfDays !== currentProgram.noOfDays ||
      data.startDate !== currentProgram.startDate ||
      data.endDate !== currentProgram.endDate
    ) {
      // Calculate new repetition dates based on the new parameters
      const noOfDays = data.noOfDays || currentProgram.noOfDays;
      const startDate = data.startDate || currentProgram.startDate;

      // If exercises exist in the incoming data, update them
      if (data.exercises && data.exercises.length > 0) {
        // Create updated exercises array with new repetition dates
        data.exercises = data.exercises.map((exercise) => {
          console.log("if cond");
          console.log(exercise);
          // Generate new repetition array
          const repetitions = [];
          const start = new Date(startDate);

          for (let i = 0; i < parseInt(noOfDays); i++) {
            const date = new Date(start);
            date.setDate(date.getDate() + i);
            repetitions.push({
              date: date.toISOString(),
              completed: false,
              feedback: "",
              color: "", // Add default empty color attribute
            });
          }

          // Transfer data from existing repetitions if possible
          if (currentProgram.exercises) {
            const existingExercise = currentProgram.exercises.find(
              (ex) =>
                ex._id &&
                exercise._id &&
                ex._id.toString() === exercise._id.toString()
            );

            if (existingExercise && existingExercise.repetitions) {
              // Preserve data based on day index rather than exact date matching
              for (let i = 0; i < repetitions.length; i++) {
                // If there's data for this day index in the old repetitions, keep it
                if (i < existingExercise.repetitions.length) {
                  const oldRep = existingExercise.repetitions[i];
                  if (oldRep) {
                    repetitions[i].completed = oldRep.completed;
                    repetitions[i].feedback = oldRep.feedback;
                    // Transfer color if it exists
                    if (oldRep.color !== undefined) {
                      repetitions[i].color = oldRep.color;
                    }
                    if (oldRep._id) {
                      repetitions[i]._id = oldRep._id;
                    }
                  }
                }
              }
            }
          }

          return {
            ...exercise,
            repetitions,
          };
        });
      } else if (currentProgram.exercises) {
        // If no exercises in incoming data, update the current program's exercises
        data.exercises = currentProgram.exercises.map((exercise) => {
          console.log("else if");
          console.log(exercise);
          // Generate new repetition array
          const repetitions = [];
          const start = new Date(startDate);

          for (let i = 0; i < parseInt(noOfDays); i++) {
            const date = new Date(start);
            date.setDate(date.getDate() + i);
            repetitions.push({
              date: date.toISOString(),
              completed: false,
              feedback: "",
              color: "", // Add default empty color attribute
            });
          }

          // Preserve data based on day index rather than exact date matching
          if (exercise.repetitions) {
            for (let i = 0; i < repetitions.length; i++) {
              // If there's data for this day index in the old repetitions, keep it
              if (i < exercise.repetitions.length) {
                const oldRep = exercise.repetitions[i];
                if (oldRep) {
                  repetitions[i].completed = oldRep.completed;
                  repetitions[i].feedback = oldRep.feedback;
                  // Transfer color if it exists
                  if (oldRep.color !== undefined) {
                    repetitions[i].color = oldRep.color;
                  }
                  if (oldRep._id) {
                    repetitions[i]._id = oldRep._id;
                  }
                }
              }
            }
          }

          return {
            ...exercise,
            repetitions,
          };
        });
      }
    }
  }

  // Update the document with the modified data
  const updatedProgram = await HomeProgram.findByIdAndUpdate(
    id,
    { $set: data },
    { new: true }
  );

  return updatedProgram;
}

async function updateHomeProgramReview(id, data) {
  const { review, reply, remarks } = data;
  console.log(review, reply, remarks);
  let updatedHomeProgram;
  if (review) {
    updatedHomeProgram = await HomeProgram.findByIdAndUpdate(
      id,
      { review },
      { new: true }
    );
  } else if (reply) {
    updatedHomeProgram = await HomeProgram.findByIdAndUpdate(
      id,
      { reply },
      { new: true }
    );
  } else {
    updateHomeProgram = await HomeProgram.findByIdAndUpdate(
      id,
      { remarks },
      { new: true }
    );
  }

  return updatedHomeProgram;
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
