const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student reference is required']
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: [true, 'Course reference is required']
  },
  lesson: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson',
    required: [true, 'Lesson reference is required']
  },
  status: {
    type: String,
    enum: ['not_started', 'in_progress', 'completed'],
    default: 'not_started'
  },
  completionPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  timeSpent: {
    type: Number, // in seconds
    default: 0
  },
  lastPosition: {
    type: Number, // for video lessons - position in seconds
    default: 0
  },
  completedAt: {
    type: Date
  },
  quizAttempts: [{
    attemptNumber: {
      type: Number,
      default: 1
    },
    answers: [{
      questionIndex: Number,
      selectedAnswer: Number,
      isCorrect: Boolean
    }],
    score: {
      type: Number,
      min: 0,
      max: 100
    },
    passed: {
      type: Boolean,
      default: false
    },
    attemptedAt: {
      type: Date,
      default: Date.now
    }
  }],
  notes: [{
    content: String,
    timestamp: Number, // for video lessons
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  bookmarks: [{
    title: String,
    timestamp: Number, // for video lessons
    note: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

// Ensure one progress record per student per lesson
progressSchema.index({ student: 1, lesson: 1 }, { unique: true });

// Calculate course progress
progressSchema.statics.calculateCourseProgress = async function(studentId, courseId) {
  const course = await mongoose.model('Course').findById(courseId);
  if (!course) return 0;

  const totalLessons = course.lessons.length;
  if (totalLessons === 0) return 0;

  const completedLessons = await this.countDocuments({
    student: studentId,
    course: courseId,
    status: 'completed'
  });

  return Math.round((completedLessons / totalLessons) * 100);
};

module.exports = mongoose.model('Progress', progressSchema);
