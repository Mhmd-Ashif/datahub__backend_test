const StudentBasicDetails = require("../models/basicDetails");
const { Student } = require("../../models/models");
const StudentMasters = require("../models/studentMaster");

// Create a new question
exports.createQuestion = async (req, res) => {
  try {
    const newQuestion = new StudentBasicDetails(req.body);
    await newQuestion.save();
    res.status(201).json(newQuestion);
  } catch (error) {
    res.status(500).json({
      message: "Error creating new question in basic details",
      error: error.message,
    });
  }
};

// Get all questions
exports.getAllQuestions = async (req, res) => {
  try {
    const questions = await StudentBasicDetails.find().sort({ questionNo: 1 });
    res.status(200).json(questions);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching questions",
      error: error.message,
    });
  }
};

// Get a single question by ID
exports.getQuestionById = async (req, res) => {
  try {
    const { id } = req.params;
    const question = await StudentBasicDetails.findById(id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }
    res.status(200).json(question);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching question",
      error: error.message,
    });
  }
};

// Update question
exports.updateQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const updatedQuestion = await StudentBasicDetails.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updatedQuestion) {
      return res.status(404).json({ message: "Question not found" });
    }
    res.status(200).json(updatedQuestion);
  } catch (error) {
    res.status(500).json({
      message: "Error updating question",
      error: error.message,
    });
  }
};

// Delete question
exports.deleteQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedQuestion = await StudentBasicDetails.findByIdAndDelete(id);
    if (!deletedQuestion) {
      return res.status(404).json({ message: "Question not found" });
    }
    res.status(200).json({ message: "Question deleted successfully" });
  } catch (error) {
    res.status(500).json({
      message: "Error deleting question",
      error: error.message,
    });
  }
};

exports.fetchStudentBasicDetails = async (req, res) => {
  try {
    const { registerNo } = req.params;

    // 1️⃣ Fetch the student by registerNo
    const student = await Student.findOne({ registerNo });
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const basicDetails = student.basicDetails || [];

    // 2️⃣ Fetch all master questions
    const allQuestions = await StudentBasicDetails.find().sort({
      questionNo: 1,
    });

    // 3️⃣ Fetch master data for reference fields
    const masterData = (await StudentMasters.findOne({ registerNo })) || {};

    // 4️⃣ Prepare response with ALL master questions
    const populated = allQuestions.map((q) => {
      const existing = basicDetails.find(
        (bd) => bd.id && bd.id.toString() === q._id.toString()
      );

      let answer = "";

      // Priority 1: Existing answer from student's basicDetails
      if (
        existing &&
        existing.answer !== undefined &&
        existing.answer !== null
      ) {
        answer = existing.answer;
      }
      // Priority 2: Master data for reference fields
      else if (q.referenceField && masterData[q.referenceField]) {
        answer = masterData[q.referenceField];
      }
      // Priority 3: Empty for new questions (will be filled by user)

      return {
        id: q._id,
        title: q.title,
        question: q.question,
        type: q.type,
        options: q.options,
        questionNo: q.questionNo,
        referenceField: q.referenceField || null,
        answer: answer,
      };
    });

    // 5️⃣ Group by title
    const grouped = Object.values(
      populated.reduce((acc, curr) => {
        if (!acc[curr.title]) {
          acc[curr.title] = {
            title: curr.title,
            questions: [],
          };
        }
        acc[curr.title].questions.push({
          id: curr.id,
          question: curr.question,
          type: curr.type,
          options: curr.options,
          questionNo: curr.questionNo,
          referenceField: curr.referenceField,
          answer: curr.answer,
        });
        return acc;
      }, {})
    );

    console.log(
      `Sent ${allQuestions.length} questions to frontend for student ${registerNo}`
    );
    console.log(`Grouped into ${grouped.length} groups`);

    res.status(200).json(grouped);
  } catch (error) {
    console.error("Error in fetchStudentBasicDetails:", error);
    res.status(500).json({
      message: "Error fetching student basic details",
      error: error.message,
    });
  }
};

exports.updateStudentBasicDetails = async (req, res) => {
  try {
    const { registerNo } = req.params;
    const { updatedQuestions } = req.body;

    // 1️⃣ Fetch student
    const student = await Student.findOne({ registerNo });
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const basicDetails = student.basicDetails || [];

    // 2️⃣ Flatten grouped input if needed
    let flatQuestions = [];
    if (Array.isArray(updatedQuestions) && updatedQuestions[0]?.questions) {
      // It's grouped by title
      updatedQuestions.forEach((group) => {
        flatQuestions = flatQuestions.concat(group.questions);
      });
    } else {
      // Already flat
      flatQuestions = updatedQuestions;
    }

    // 3️⃣ Update logic based on your requirements
    if (basicDetails.length === 0) {
      // If basicDetails array is empty, save all incoming objects with only id and answer
      flatQuestions.forEach((q) => {
        basicDetails.push({
          id: q.id,
          answer: q.answer ?? "",
        });
      });
    } else {
      // If basicDetails array is not empty
      flatQuestions.forEach((q) => {
        const existingIndex = basicDetails.findIndex(
          (bd) => bd.id.toString() === q.id.toString()
        );

        if (existingIndex !== -1) {
          // Update the answer if id matches
          basicDetails[existingIndex].answer = q.answer ?? "";
        } else {
          // Append the remaining questions
          basicDetails.push({
            id: q.id,
            answer: q.answer ?? "",
          });
        }
      });
    }

    // 4️⃣ Save updated data
    student.basicDetails = basicDetails;
    await student.save();

    res.status(200).json({
      message: "Student basic details updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Error updating student basic details",
      error: error.message,
    });
  }
};
