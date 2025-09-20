const express = require('express');
const { body, validationResult } = require('express-validator');
const Progress = require('../models/Progress');
const Lesson = require('../models/Lesson');
const Course = require('../models/Course');
const Student = require('../models/Student');
const { auth, requireStudent } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/progress/lesson/:lessonId
// @desc    Start or update lesson progress
// @access  Private (Student only)
router.post('/lesson/:lessonId', auth, requireStudent, [
  body('status').optional().isIn(['not_started', 'in_progress', 'completed']).withMessage('Invalid status'),
  body('completionPercentage').optional().isFloat({ min: 0, max: 100 }).withMessage('Completion percentage must be between 0 and 100'),
  body('timeSpent').optional().isInt({ min: 0 }).withMessage('Time spent must be a positive integer'),
  body('lastPosition').optional().isInt({ min: 0 }).withMessage('Last position must be a positive integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { status, completionPercentage, timeSpent, lastPosition } = req.body;

    // Check if lesson exists and student is enrolled
    const lesson = await Lesson.findById(req.params.lessonId).populate('course', 'instructor');
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    // Check if student is enrolled in the course
    const isEnrolled = req.user.enrolledCourses.some(
      enrollment => enrollment.course.toString() === lesson.course._id.toString()
    );

    if (!isEnrolled) {
      return res.status(403).json({
        success: false,
        message: 'You must be enrolled in this course to track progress'
      });
    }

    // Find or create progress record
    let progress = await Progress.findOne({
      student: req.user._id,
      lesson: req.params.lessonId
    });

    if (!progress) {
      progress = new Progress({
        student: req.user._id,
        course: lesson.course._id,
        lesson: req.params.lessonId
      });
    }

    // Update progress fields
    if (status) progress.status = status;
    if (completionPercentage !== undefined) progress.completionPercentage = completionPercentage;
    if (timeSpent !== undefined) progress.timeSpent = timeSpent;
    if (lastPosition !== undefined) progress.lastPosition = lastPosition;

    // Set completion date if status is completed
    if (status === 'completed' && progress.status !== 'completed') {
      progress.completedAt = new Date();
    }

    await progress.save();

    // Update student's course progress
    await updateStudentCourseProgress(req.user._id, lesson.course._id);

    res.json({
      success: true,
      message: 'Progress updated successfully',
      data: progress
    });
  } catch (error) {
    console.error('Update lesson progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating progress'
    });
  }
});

// @route   GET /api/progress/lesson/:lessonId
// @desc    Get lesson progress
// @access  Private (Student only)
router.get('/lesson/:lessonId', auth, requireStudent, async (req, res) => {
  try {
    const progress = await Progress.findOne({
      student: req.user._id,
      lesson: req.params.lessonId
    }).populate('lesson', 'title type duration');

    if (!progress) {
      return res.json({
        success: true,
        data: {
          status: 'not_started',
          completionPercentage: 0,
          timeSpent: 0,
          lastPosition: 0
        }
      });
    }

    res.json({
      success: true,
      data: progress
    });
  } catch (error) {
    console.error('Get lesson progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching progress'
    });
  }
});

// @route   GET /api/progress/course/:courseId
// @desc    Get course progress
// @access  Private (Student only)
router.get('/course/:courseId', auth, requireStudent, async (req, res) => {
  try {
    // Check if student is enrolled
    const isEnrolled = req.user.enrolledCourses.some(
      enrollment => enrollment.course.toString() === req.params.courseId
    );

    if (!isEnrolled) {
      return res.status(403).json({
        success: false,
        message: 'You must be enrolled in this course to view progress'
      });
    }

    // Get all lesson progress for the course
    const progressRecords = await Progress.find({
      student: req.user._id,
      course: req.params.courseId
    }).populate('lesson', 'title type duration order');

    // Get course details
    const course = await Course.findById(req.params.courseId)
      .populate('lessons', 'title type duration order')
      .lean();

    // Calculate overall progress
    const totalLessons = course.lessons.length;
    const completedLessons = progressRecords.filter(p => p.status === 'completed').length;
    const overallProgress = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0;

    // Calculate total time spent
    const totalTimeSpent = progressRecords.reduce((sum, p) => sum + (p.timeSpent || 0), 0);

    // Create lesson progress map
    const lessonProgress = {};
    progressRecords.forEach(progress => {
      lessonProgress[progress.lesson._id.toString()] = {
        status: progress.status,
        completionPercentage: progress.completionPercentage,
        timeSpent: progress.timeSpent,
        lastPosition: progress.lastPosition,
        completedAt: progress.completedAt
      };
    });

    res.json({
      success: true,
      data: {
        courseId: req.params.courseId,
        overallProgress: Math.round(overallProgress * 10) / 10,
        completedLessons,
        totalLessons,
        totalTimeSpent,
        lessonProgress
      }
    });
  } catch (error) {
    console.error('Get course progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching course progress'
    });
  }
});

// @route   POST /api/progress/quiz/:lessonId
// @desc    Submit quiz answers
// @access  Private (Student only)
router.post('/quiz/:lessonId', auth, requireStudent, [
  body('answers').isArray().withMessage('Answers must be an array'),
  body('answers.*.questionIndex').isInt({ min: 0 }).withMessage('Question index must be a non-negative integer'),
  body('answers.*.selectedAnswer').isInt({ min: 0 }).withMessage('Selected answer must be a non-negative integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { answers } = req.body;

    // Get lesson with quiz data
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson || lesson.type !== 'quiz' || !lesson.content.quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check if student is enrolled
    const isEnrolled = req.user.enrolledCourses.some(
      enrollment => enrollment.course.toString() === lesson.course.toString()
    );

    if (!isEnrolled) {
      return res.status(403).json({
        success: false,
        message: 'You must be enrolled in this course to take the quiz'
      });
    }

    // Find or create progress record
    let progress = await Progress.findOne({
      student: req.user._id,
      lesson: req.params.lessonId
    });

    if (!progress) {
      progress = new Progress({
        student: req.user._id,
        course: lesson.course,
        lesson: req.params.lessonId
      });
    }

    // Grade the quiz
    const quiz = lesson.content.quiz;
    let correctAnswers = 0;
    const gradedAnswers = answers.map(answer => {
      const question = quiz.questions[answer.questionIndex];
      const isCorrect = answer.selectedAnswer === question.correctAnswer;
      if (isCorrect) correctAnswers++;
      
      return {
        questionIndex: answer.questionIndex,
        selectedAnswer: answer.selectedAnswer,
        isCorrect
      };
    });

    const score = Math.round((correctAnswers / quiz.questions.length) * 100);
    const passed = score >= quiz.passingScore;

    // Add quiz attempt
    const attemptNumber = progress.quizAttempts.length + 1;
    progress.quizAttempts.push({
      attemptNumber,
      answers: gradedAnswers,
      score,
      passed,
      attemptedAt: new Date()
    });

    // Update lesson status if passed
    if (passed && progress.status !== 'completed') {
      progress.status = 'completed';
      progress.completionPercentage = 100;
      progress.completedAt = new Date();
    }

    await progress.save();

    // Update student's course progress
    await updateStudentCourseProgress(req.user._id, lesson.course);

    res.json({
      success: true,
      message: 'Quiz submitted successfully',
      data: {
        score,
        passed,
        correctAnswers,
        totalQuestions: quiz.questions.length,
        passingScore: quiz.passingScore,
        attemptNumber
      }
    });
  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while submitting quiz'
    });
  }
});

// @route   POST /api/progress/notes/:lessonId
// @desc    Add note to lesson
// @access  Private (Student only)
router.post('/notes/:lessonId', auth, requireStudent, [
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Note content must be between 1 and 1000 characters'),
  body('timestamp').optional().isInt({ min: 0 }).withMessage('Timestamp must be a non-negative integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { content, timestamp = 0 } = req.body;

    // Check if lesson exists and student is enrolled
    const lesson = await Lesson.findById(req.params.lessonId).populate('course');
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    const isEnrolled = req.user.enrolledCourses.some(
      enrollment => enrollment.course.toString() === lesson.course._id.toString()
    );

    if (!isEnrolled) {
      return res.status(403).json({
        success: false,
        message: 'You must be enrolled in this course to add notes'
      });
    }

    // Find or create progress record
    let progress = await Progress.findOne({
      student: req.user._id,
      lesson: req.params.lessonId
    });

    if (!progress) {
      progress = new Progress({
        student: req.user._id,
        course: lesson.course._id,
        lesson: req.params.lessonId
      });
    }

    // Add note
    progress.notes.push({
      content,
      timestamp,
      createdAt: new Date()
    });

    await progress.save();

    res.json({
      success: true,
      message: 'Note added successfully',
      data: {
        note: progress.notes[progress.notes.length - 1]
      }
    });
  } catch (error) {
    console.error('Add note error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while adding note'
    });
  }
});

// @route   POST /api/progress/bookmarks/:lessonId
// @desc    Add bookmark to lesson
// @access  Private (Student only)
router.post('/bookmarks/:lessonId', auth, requireStudent, [
  body('title').trim().isLength({ min: 1, max: 100 }).withMessage('Bookmark title must be between 1 and 100 characters'),
  body('timestamp').isInt({ min: 0 }).withMessage('Timestamp must be a non-negative integer'),
  body('note').optional().trim().isLength({ max: 500 }).withMessage('Bookmark note must be less than 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { title, timestamp, note = '' } = req.body;

    // Check if lesson exists and student is enrolled
    const lesson = await Lesson.findById(req.params.lessonId).populate('course');
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    const isEnrolled = req.user.enrolledCourses.some(
      enrollment => enrollment.course.toString() === lesson.course._id.toString()
    );

    if (!isEnrolled) {
      return res.status(403).json({
        success: false,
        message: 'You must be enrolled in this course to add bookmarks'
      });
    }

    // Find or create progress record
    let progress = await Progress.findOne({
      student: req.user._id,
      lesson: req.params.lessonId
    });

    if (!progress) {
      progress = new Progress({
        student: req.user._id,
        course: lesson.course._id,
        lesson: req.params.lessonId
      });
    }

    // Add bookmark
    progress.bookmarks.push({
      title,
      timestamp,
      note,
      createdAt: new Date()
    });

    await progress.save();

    res.json({
      success: true,
      message: 'Bookmark added successfully',
      data: {
        bookmark: progress.bookmarks[progress.bookmarks.length - 1]
      }
    });
  } catch (error) {
    console.error('Add bookmark error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while adding bookmark'
    });
  }
});

// Helper function to update student's course progress
async function updateStudentCourseProgress(studentId, courseId) {
  try {
    const courseProgress = await Progress.calculateCourseProgress(studentId, courseId);
    
    await Student.findByIdAndUpdate(studentId, {
      $set: {
        'enrolledCourses.$[elem].progress': courseProgress,
        'enrolledCourses.$[elem].lastAccessed': new Date()
      }
    }, {
      arrayFilters: [{ 'elem.course': courseId }]
    });
  } catch (error) {
    console.error('Update course progress error:', error);
  }
}

module.exports = router;
