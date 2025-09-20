import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetail from './pages/CourseDetail.jsx';
import Lesson from './pages/Lesson.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Profile from './pages/Profile.jsx';
import CreateCourse from './pages/CreateCourse.jsx';
import EditCourse from './pages/EditCourse.jsx';
import MyCourses from './pages/MyCourses.jsx';
import LoadingSpinner from './components/LoadingSpinner.jsx';

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <Layout>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Home />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/courses/:id" element={<CourseDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* Protected routes */}
        {user && (
          <>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/my-courses" element={<MyCourses />} />
            <Route path="/courses/:id/lesson/:lessonId" element={<Lesson />} />
            
            {/* Instructor routes */}
            {user.userType === 'instructor' && (
              <>
                <Route path="/create-course" element={<CreateCourse />} />
                <Route path="/edit-course/:id" element={<EditCourse />} />
              </>
            )}
          </>
        )}
        
        {/* 404 route */}
        <Route path="*" element={
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
              <h1 className="text-4xl font-bold text-gray-900 mb-4">404</h1>
              <p className="text-gray-600 mb-8">Page not found</p>
              <a href="/" className="btn btn-primary">
                Go Home
              </a>
            </div>
          </div>
        } />
      </Routes>
    </Layout>
  );
}

export default App;
