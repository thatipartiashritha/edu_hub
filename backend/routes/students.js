const express = require('express');
const { body, validationResult } = require('express-validator');
const Student = require('../models/Student');
const Course = require('../models/Course');
const { auth, requireStudent } = require('../middleware/auth');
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
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// @route   GET /api/students/profile
// @desc    Get student profile
// @access  Private (Student only)
router.get('/profile', auth, requireStudent, async (req, res) => {
  try {
    const student = await Student.findById(req.user._id)
      .populate('enrolledCourses.course', 'title thumbnail instructor category level price')
      .populate('enrolledCourses.course.instructor', 'firstName lastName')
      .lean();

    res.json({
      success: true,
      data: student
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching profile'
    });
  }
});

// @route   PUT /api/students/profile
// @desc    Update student profile
// @access  Private (Student only)
router.put('/profile', auth, requireStudent, upload.single('profilePicture'), [
  body('firstName').optional().trim().isLength({ min: 1, max: 50 }).withMessage('First name must be less than 50 characters'),
  body('lastName').optional().trim().isLength({ min: 1, max: 50 }).withMessage('Last name must be less than 50 characters'),
  body('phone').optional().matches(/^[\+]?[1-9][\d]{0,15}$/).withMessage('Please enter a valid phone number'),
  body('bio').optional().isLength({ max: 500 }).withMessage('Bio cannot exceed 500 characters'),
  body('interests').optional().isArray().withMessage('Interests must be an array')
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

    const { firstName, lastName, phone, bio, interests, dateOfBirth } = req.body;

    // Upload profile picture if provided
    if (req.file) {
      const result = await cloudinary.uploader.upload_stream(
        { resource_type: 'image', folder: 'eduhub/students' },
        (error, result) => {
          if (error) throw error;
          req.user.profilePicture = result.secure_url;
        }
      ).end(req.file.buffer);
    }

    // Update profile fields
    if (firstName) req.user.firstName = firstName;
    if (lastName) req.user.lastName = lastName;
    if (phone) req.user.phone = phone;
    if (bio !== undefined) req.user.bio = bio;
    if (interests) req.user.interests = Array.isArray(interests) ? interests : [];
    if (dateOfBirth) req.user.dateOfBirth = new Date(dateOfBirth);

    await req.user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: req.user
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating profile'
    });
  }
});

// @route   POST /api/students/enroll/:courseId
// @desc    Enroll in a course
// @access  Private (Student only)
router.post('/enroll/:courseId', auth, requireStudent, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    if (!course.isPublished) {
      return res.status(400).json({
        success: false,
        message: 'Course is not available for enrollment'
      });
    }

    // Check if already enrolled
    const isEnrolled = req.user.enrolledCourses.some(
      enrollment => enrollment.course.toString() === req.params.courseId
    );

    if (isEnrolled) {
      return res.status(400).json({
        success: false,
        message: 'You are already enrolled in this course'
      });
    }

    // Add course to student's enrolled courses
    req.user.enrolledCourses.push({
      course: req.params.courseId,
      enrolledAt: new Date(),
      progress: 0,
      completedLessons: [],
      lastAccessed: new Date()
    });

    await req.user.save();

    // Update course enrollment count
    await Course.findByIdAndUpdate(req.params.courseId, { $inc: { enrollmentCount: 1 } });

    res.json({
      success: true,
      message: 'Successfully enrolled in course',
      data: {
        courseId: req.params.courseId,
        enrolledAt: new Date()
      }
    });
  } catch (error) {
    console.error('Enroll course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while enrolling in course'
    });
  }
});

// @route   DELETE /api/students/enroll/:courseId
// @desc    Unenroll from a course
// @access  Private (Student only)
router.delete('/enroll/:courseId', auth, requireStudent, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if enrolled
    const enrollmentIndex = req.user.enrolledCourses.findIndex(
      enrollment => enrollment.course.toString() === req.params.courseId
    );

    if (enrollmentIndex === -1) {
      return res.status(400).json({
        success: false,
        message: 'You are not enrolled in this course'
      });
    }

    // Remove course from student's enrolled courses
    req.user.enrolledCourses.splice(enrollmentIndex, 1);
    await req.user.save();

    // Update course enrollment count
    await Course.findByIdAndUpdate(req.params.courseId, { $inc: { enrollmentCount: -1 } });

    res.json({
      success: true,
      message: 'Successfully unenrolled from course'
    });
  } catch (error) {
    console.error('Unenroll course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while unenrolling from course'
    });
  }
});

// @route   GET /api/students/courses
// @desc    Get student's enrolled courses
// @access  Private (Student only)
router.get('/courses', auth, requireStudent, async (req, res) => {
  try {
    const student = await Student.findById(req.user._id)
      .populate({
        path: 'enrolledCourses.course',
        select: 'title thumbnail instructor category level price duration rating enrollmentCount',
        populate: {
          path: 'instructor',
          select: 'firstName lastName profilePicture'
        }
      })
      .lean();

    const enrolledCourses = student.enrolledCourses.map(enrollment => ({
      ...enrollment.course,
      enrollment: {
        enrolledAt: enrollment.enrolledAt,
        progress: enrollment.progress,
        lastAccessed: enrollment.lastAccessed
      }
    }));

    res.json({
      success: true,
      data: enrolledCourses
    });
  } catch (error) {
    console.error('Get enrolled courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching enrolled courses'
    });
  }
});

// @route   GET /api/students/courses/:courseId
// @desc    Get specific enrolled course details
// @access  Private (Student only)
router.get('/courses/:courseId', auth, requireStudent, async (req, res) => {
  try {
    const enrollment = req.user.enrolledCourses.find(
      enrollment => enrollment.course.toString() === req.params.courseId
    );

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: 'You are not enrolled in this course'
      });
    }

    const course = await Course.findById(req.params.courseId)
      .populate('instructor', 'firstName lastName bio profilePicture expertise rating')
      .populate({
        path: 'lessons',
        select: 'title description type duration isFree order',
        options: { sort: { order: 1 } }
      })
      .lean();

    res.json({
      success: true,
      data: {
        ...course,
        enrollment: {
          enrolledAt: enrollment.enrolledAt,
          progress: enrollment.progress,
          completedLessons: enrollment.completedLessons,
          lastAccessed: enrollment.lastAccessed
        }
      }
    });
  } catch (error) {
    console.error('Get course details error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching course details'
    });
  }
});

// @route   PUT /api/students/courses/:courseId/progress
// @desc    Update course progress
// @access  Private (Student only)
router.put('/courses/:courseId/progress', auth, requireStudent, [
  body('progress').isFloat({ min: 0, max: 100 }).withMessage('Progress must be between 0 and 100'),
  body('lastAccessed').optional().isISO8601().withMessage('Invalid date format')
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

    const { progress, lastAccessed } = req.body;

    const enrollment = req.user.enrolledCourses.find(
      enrollment => enrollment.course.toString() === req.params.courseId
    );

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: 'You are not enrolled in this course'
      });
    }

    // Update progress
    enrollment.progress = Math.min(100, Math.max(0, parseFloat(progress)));
    enrollment.lastAccessed = lastAccessed ? new Date(lastAccessed) : new Date();

    await req.user.save();

    res.json({
      success: true,
      message: 'Progress updated successfully',
      data: {
        progress: enrollment.progress,
        lastAccessed: enrollment.lastAccessed
      }
    });
  } catch (error) {
    console.error('Update progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating progress'
    });
  }
});

// @route   GET /api/students/dashboard
// @desc    Get student dashboard data
// @access  Private (Student only)
router.get('/dashboard', auth, requireStudent, async (req, res) => {
  try {
    const student = await Student.findById(req.user._id)
      .populate({
        path: 'enrolledCourses.course',
        select: 'title thumbnail instructor category level price duration rating',
        populate: {
          path: 'instructor',
          select: 'firstName lastName'
        }
      })
      .lean();

    // Calculate statistics
    const totalCourses = student.enrolledCourses.length;
    const completedCourses = student.enrolledCourses.filter(
      enrollment => enrollment.progress === 100
    ).length;
    const inProgressCourses = student.enrolledCourses.filter(
      enrollment => enrollment.progress > 0 && enrollment.progress < 100
    ).length;
    const averageProgress = totalCourses > 0 
      ? student.enrolledCourses.reduce((sum, enrollment) => sum + enrollment.progress, 0) / totalCourses
      : 0;

    // Get recent activity (last 5 courses accessed)
    const recentCourses = student.enrolledCourses
      .sort((a, b) => new Date(b.lastAccessed) - new Date(a.lastAccessed))
      .slice(0, 5)
      .map(enrollment => ({
        ...enrollment.course,
        enrollment: {
          progress: enrollment.progress,
          lastAccessed: enrollment.lastAccessed
        }
      }));

    res.json({
      success: true,
      data: {
        statistics: {
          totalCourses,
          completedCourses,
          inProgressCourses,
          averageProgress: Math.round(averageProgress * 10) / 10
        },
        recentCourses,
        profile: {
          firstName: student.firstName,
          lastName: student.lastName,
          profilePicture: student.profilePicture,
          bio: student.bio
        }
      }
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching dashboard data'
    });
  }
});

module.exports = router;
