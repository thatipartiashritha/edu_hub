import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      delete api.defaults.headers.common['Authorization'];
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API endpoints
export const endpoints = {
  // Auth
  login: '/auth/login',
  registerStudent: '/auth/register/student',
  registerInstructor: '/auth/register/instructor',
  me: '/auth/me',
  logout: '/auth/logout',
  
  // Courses
  courses: '/courses',
  course: (id) => `/courses/${id}`,
  createCourse: '/courses',
  updateCourse: (id) => `/courses/${id}`,
  deleteCourse: (id) => `/courses/${id}`,
  publishCourse: (id) => `/courses/${id}/publish`,
  
  // Lessons
  lessons: (courseId) => `/lessons/course/${courseId}`,
  lesson: (id) => `/lessons/${id}`,
  createLesson: '/lessons',
  updateLesson: (id) => `/lessons/${id}`,
  deleteLesson: (id) => `/lessons/${id}`,
  publishLesson: (id) => `/lessons/${id}/publish`,
  
  // Students
  studentProfile: '/students/profile',
  enrollCourse: (courseId) => `/students/enroll/${courseId}`,
  unenrollCourse: (courseId) => `/students/enroll/${courseId}`,
  studentCourses: '/students/courses',
  studentCourse: (courseId) => `/students/courses/${courseId}`,
  updateProgress: (courseId) => `/students/courses/${courseId}/progress`,
  dashboard: '/students/dashboard',
  
  // Progress
  lessonProgress: (lessonId) => `/progress/lesson/${lessonId}`,
  courseProgress: (courseId) => `/progress/course/${courseId}`,
  submitQuiz: (lessonId) => `/progress/quiz/${lessonId}`,
  addNote: (lessonId) => `/progress/notes/${lessonId}`,
  addBookmark: (lessonId) => `/progress/bookmarks/${lessonId}`,
};

// Helper functions
export const handleApiError = (error) => {
  if (error.response) {
    // Server responded with error status
    return error.response.data.message || 'An error occurred';
  } else if (error.request) {
    // Request was made but no response received
    return 'Network error. Please check your connection.';
  } else {
    // Something else happened
    return error.message || 'An unexpected error occurred';
  }
};

export default api;
