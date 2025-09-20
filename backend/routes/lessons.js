const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Lesson = require('../models/Lesson');
const Course = require('../models/Course');
const { auth, requireInstructor } = require('../middleware/auth');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;

const router = express.Router();

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB limit for videos
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['video/mp4', 'video/webm', 'video/ogg', 'image/jpeg', 'image/png', 'image/gif'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only video and image files are allowed'), false);
    }
  }
});

// @route   GET /api/lessons/course/:courseId
// @desc    Get all lessons for a course
// @access  Public (for published courses)
router.get('/course/:courseId', async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if course is published or user is instructor
    if (!course.isPublished && req.user?.userType !== 'instructor') {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    const lessons = await Lesson.find({ course: req.params.courseId })
      .sort({ order: 1 })
      .select('-content.quiz.questions.correctAnswer') // Hide correct answers
      .lean();

    res.json({
      success: true,
      data: lessons
    });
  } catch (error) {
    console.error('Get lessons error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching lessons'
    });
  }
});

// @route   GET /api/lessons/:id
// @desc    Get single lesson by ID
// @access  Private (enrolled students or instructor)
router.get('/:id', auth, async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id)
      .populate('course', 'title instructor isPublished')
      .lean();

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    // Check access permissions
    const isInstructor = req.userType === 'instructor' && 
      lesson.course.instructor.toString() === req.user._id.toString();
    
    const isEnrolledStudent = req.userType === 'student' && 
      req.user.enrolledCourses.some(enrollment => 
        enrollment.course.toString() === lesson.course._id.toString()
      );

    if (!isInstructor && !isEnrolledStudent) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You must be enrolled in this course to view lessons.'
      });
    }

    // Hide correct answers for non-instructors
    if (req.userType !== 'instructor' && lesson.content.quiz) {
      lesson.content.quiz.questions = lesson.content.quiz.questions.map(q => ({
        question: q.question,
        options: q.options,
        explanation: q.explanation
      }));
    }

    res.json({
      success: true,
      data: lesson
    });
  } catch (error) {
    console.error('Get lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching lesson'
    });
  }
});

// @route   POST /api/lessons
// @desc    Create a new lesson
// @access  Private (Instructor only)
router.post('/', auth, requireInstructor, upload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'attachments', maxCount: 5 }
]), [
  body('title').trim().isLength({ min: 1, max: 100 }).withMessage('Title is required and must be less than 100 characters'),
  body('course').isMongoId().withMessage('Valid course ID is required'),
  body('type').isIn(['video', 'text', 'quiz', 'assignment', 'live']).withMessage('Invalid lesson type'),
  body('order').isInt({ min: 1 }).withMessage('Order must be a positive integer')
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

    const {
      title,
      description,
      course,
      type,
      order,
      textContent,
      isFree = false,
      prerequisites = [],
      resources = [],
      estimatedTime,
      difficulty = 'Medium'
    } = req.body;

    // Check if course exists and instructor owns it
    const courseDoc = await Course.findById(course);
    if (!courseDoc) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    if (courseDoc.instructor.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add lessons to this course'
      });
    }

    // Upload video if provided
    let videoUrl = '';
    let videoDuration = 0;
    
    if (req.files.video) {
      const videoResult = await cloudinary.uploader.upload_stream(
        { 
          resource_type: 'video', 
          folder: 'eduhub/lessons/videos',
          chunk_size: 6000000
        },
        (error, result) => {
          if (error) throw error;
          videoUrl = result.secure_url;
          videoDuration = result.duration;
        }
      ).end(req.files.video[0].buffer);
    }

    // Upload attachments if provided
    const attachments = [];
    if (req.files.attachments) {
      for (const file of req.files.attachments) {
        const result = await cloudinary.uploader.upload_stream(
          { resource_type: 'auto', folder: 'eduhub/lessons/attachments' },
          (error, result) => {
            if (error) throw error;
            attachments.push({
              name: file.originalname,
              url: result.secure_url,
              type: file.mimetype,
              size: file.size
            });
          }
        ).end(file.buffer);
      }
    }

    // Parse quiz data if provided
    let quizData = null;
    if (type === 'quiz' && req.body.quiz) {
      try {
        quizData = JSON.parse(req.body.quiz);
      } catch (error) {
        return res.status(400).json({
          success: false,
          message: 'Invalid quiz data format'
        });
      }
    }

    const lesson = new Lesson({
      title,
      description,
      course,
      type,
      order: parseInt(order),
      content: {
        videoUrl,
        videoDuration,
        textContent: textContent || '',
        attachments,
        quiz: quizData
      },
      isFree: isFree === 'true' || isFree === true,
      prerequisites: Array.isArray(prerequisites) ? prerequisites : [],
      resources: Array.isArray(resources) ? resources : [],
      estimatedTime: estimatedTime ? parseInt(estimatedTime) : 0,
      difficulty
    });

    await lesson.save();

    // Add lesson to course
    await Course.findByIdAndUpdate(course, { $push: { lessons: lesson._id } });

    res.status(201).json({
      success: true,
      message: 'Lesson created successfully',
      data: lesson
    });
  } catch (error) {
    console.error('Create lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating lesson'
    });
  }
});

// @route   PUT /api/lessons/:id
// @desc    Update a lesson
// @access  Private (Instructor only, lesson owner)
router.put('/:id', auth, requireInstructor, upload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'attachments', maxCount: 5 }
]), [
  body('title').optional().trim().isLength({ min: 1, max: 100 }).withMessage('Title must be less than 100 characters'),
  body('type').optional().isIn(['video', 'text', 'quiz', 'assignment', 'live']).withMessage('Invalid lesson type')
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

    const lesson = await Lesson.findById(req.params.id).populate('course', 'instructor');
    
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    // Check if instructor owns the course
    if (lesson.course.instructor.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this lesson'
      });
    }

    // Update video if provided
    if (req.files.video) {
      const videoResult = await cloudinary.uploader.upload_stream(
        { 
          resource_type: 'video', 
          folder: 'eduhub/lessons/videos',
          chunk_size: 6000000
        },
        (error, result) => {
          if (error) throw error;
          lesson.content.videoUrl = result.secure_url;
          lesson.content.videoDuration = result.duration;
        }
      ).end(req.files.video[0].buffer);
    }

    // Update attachments if provided
    if (req.files.attachments) {
      const newAttachments = [];
      for (const file of req.files.attachments) {
        const result = await cloudinary.uploader.upload_stream(
          { resource_type: 'auto', folder: 'eduhub/lessons/attachments' },
          (error, result) => {
            if (error) throw error;
            newAttachments.push({
              name: file.originalname,
              url: result.secure_url,
              type: file.mimetype,
              size: file.size
            });
          }
        ).end(file.buffer);
      }
      lesson.content.attachments = [...lesson.content.attachments, ...newAttachments];
    }

    // Update lesson fields
    const updateFields = ['title', 'description', 'type', 'order', 'textContent', 'isFree', 'prerequisites', 'resources', 'estimatedTime', 'difficulty'];
    
    updateFields.forEach(field => {
      if (req.body[field] !== undefined) {
        if (field === 'isFree') {
          lesson[field] = req.body[field] === 'true' || req.body[field] === true;
        } else if (['order', 'estimatedTime'].includes(field)) {
          lesson[field] = parseInt(req.body[field]);
        } else if (['prerequisites', 'resources'].includes(field)) {
          lesson[field] = Array.isArray(req.body[field]) ? req.body[field] : [];
        } else {
          lesson[field] = req.body[field];
        }
      }
    });

    // Update quiz data if provided
    if (req.body.quiz) {
      try {
        lesson.content.quiz = JSON.parse(req.body.quiz);
      } catch (error) {
        return res.status(400).json({
          success: false,
          message: 'Invalid quiz data format'
        });
      }
    }

    await lesson.save();

    res.json({
      success: true,
      message: 'Lesson updated successfully',
      data: lesson
    });
  } catch (error) {
    console.error('Update lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating lesson'
    });
  }
});

// @route   DELETE /api/lessons/:id
// @desc    Delete a lesson
// @access  Private (Instructor only, lesson owner)
router.delete('/:id', auth, requireInstructor, async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id).populate('course', 'instructor');
    
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    // Check if instructor owns the course
    if (lesson.course.instructor.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this lesson'
      });
    }

    // Remove lesson from course
    await Course.findByIdAndUpdate(lesson.course._id, { $pull: { lessons: lesson._id } });

    // Delete the lesson
    await Lesson.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Lesson deleted successfully'
    });
  } catch (error) {
    console.error('Delete lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting lesson'
    });
  }
});

// @route   PATCH /api/lessons/:id/publish
// @desc    Publish/unpublish a lesson
// @access  Private (Instructor only, lesson owner)
router.patch('/:id/publish', auth, requireInstructor, async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id).populate('course', 'instructor');
    
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    // Check if instructor owns the course
    if (lesson.course.instructor.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to modify this lesson'
      });
    }

    lesson.isPublished = !lesson.isPublished;
    await lesson.save();

    res.json({
      success: true,
      message: `Lesson ${lesson.isPublished ? 'published' : 'unpublished'} successfully`,
      data: { isPublished: lesson.isPublished }
    });
  } catch (error) {
    console.error('Publish lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating lesson status'
    });
  }
});

module.exports = router;
