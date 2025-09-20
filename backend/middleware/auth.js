const jwt = require('jsonwebtoken');
const Student = require('../models/Student');
const Instructor = require('../models/Instructor');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Access denied. No token provided.' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if user exists and is active
    let user = await Student.findById(decoded.id).select('-password');
    let userType = 'student';
    
    if (!user) {
      user = await Instructor.findById(decoded.id).select('-password');
      userType = 'instructor';
    }
    
    if (!user || !user.isActive) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid token or user not found.' 
      });
    }

    req.user = user;
    req.userType = userType;
    next();
  } catch (error) {
    res.status(401).json({ 
      success: false, 
      message: 'Invalid token.' 
    });
  }
};

const requireInstructor = (req, res, next) => {
  if (req.userType !== 'instructor') {
    return res.status(403).json({ 
      success: false, 
      message: 'Access denied. Instructor privileges required.' 
    });
  }
  next();
};

const requireStudent = (req, res, next) => {
  if (req.userType !== 'student') {
    return res.status(403).json({ 
      success: false, 
      message: 'Access denied. Student privileges required.' 
    });
  }
  next();
};

module.exports = { auth, requireInstructor, requireStudent };
