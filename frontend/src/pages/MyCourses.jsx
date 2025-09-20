import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { api, endpoints } from '../utils/api';
import { Play, Clock, CheckCircle, BookOpen, Search } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

const MyCourses = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all'); // all, in-progress, completed

  const { data: courses, isLoading } = useQuery(
    'my-courses',
    () => api.get(endpoints.studentCourses),
    {
      select: (data) => data.data.data
    }
  );

  const filteredCourses = courses?.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.category.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (filter === 'completed') {
      return matchesSearch && course.enrollment.progress === 100;
    } else if (filter === 'in-progress') {
      return matchesSearch && course.enrollment.progress > 0 && course.enrollment.progress < 100;
    }
    
    return matchesSearch;
  });

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const getProgressColor = (progress) => {
    if (progress === 100) return 'bg-green-500';
    if (progress > 0) return 'bg-primary-500';
    return 'bg-gray-300';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">My Courses</h1>
          <p className="text-gray-600">
            Continue your learning journey and track your progress
          </p>
        </div>

        {/* Search and Filter */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search your courses..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input pl-10 w-full"
                />
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setFilter('all')}
                className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-outline'}`}
              >
                All Courses
              </button>
              <button
                onClick={() => setFilter('in-progress')}
                className={`btn btn-sm ${filter === 'in-progress' ? 'btn-primary' : 'btn-outline'}`}
              >
                In Progress
              </button>
              <button
                onClick={() => setFilter('completed')}
                className={`btn btn-sm ${filter === 'completed' ? 'btn-primary' : 'btn-outline'}`}
              >
                Completed
              </button>
            </div>
          </div>
        </div>

        {/* Courses Grid */}
        {filteredCourses?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => (
              <div key={course._id} className="bg-white rounded-lg shadow-sm border overflow-hidden hover:shadow-md transition-shadow">
                <div className="relative">
                  <img
                    src={course.thumbnail || '/api/placeholder/300/200'}
                    alt={course.title}
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute top-2 left-2">
                    <span className="bg-primary-600 text-white text-xs font-medium px-2 py-1 rounded">
                      {course.category}
                    </span>
                  </div>
                  <div className="absolute top-2 right-2">
                    <span className="bg-white text-gray-900 text-xs font-medium px-2 py-1 rounded shadow">
                      {course.level}
                    </span>
                  </div>
                  {course.enrollment.progress === 100 && (
                    <div className="absolute bottom-2 right-2">
                      <div className="bg-green-500 text-white rounded-full p-1">
                        <CheckCircle className="w-4 h-4" />
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                    {course.title}
                  </h3>
                  
                  <div className="flex items-center mb-4">
                    <img
                      src={course.instructor.profilePicture || '/api/placeholder/32/32'}
                      alt={course.instructor.firstName}
                      className="w-8 h-8 rounded-full mr-3"
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {course.instructor.firstName} {course.instructor.lastName}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {/* Progress */}
                    <div>
                      <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
                        <span>Progress</span>
                        <span>{course.enrollment.progress}%</span>
                      </div>
                      <div className="progress-bar">
                        <div 
                          className={`progress-fill ${getProgressColor(course.enrollment.progress)}`}
                          style={{ width: `${course.enrollment.progress}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Course Stats */}
                    <div className="flex items-center justify-between text-sm text-gray-500">
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1" />
                        <span>{formatDuration(course.duration)}</span>
                      </div>
                      <div className="flex items-center">
                        <BookOpen className="w-4 h-4 mr-1" />
                        <span>{course.lessons?.length || 0} lessons</span>
                      </div>
                    </div>

                    {/* Last Accessed */}
                    <div className="text-xs text-gray-500">
                      Last accessed: {new Date(course.enrollment.lastAccessed).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="mt-4">
                    {course.enrollment.progress === 100 ? (
                      <div className="flex items-center justify-center text-green-600 text-sm font-medium">
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Course Completed
                      </div>
                    ) : (
                      <Link
                        to={`/courses/${course._id}`}
                        className="btn btn-primary w-full flex items-center justify-center"
                      >
                        <Play className="w-4 h-4 mr-2" />
                        {course.enrollment.progress > 0 ? 'Continue Learning' : 'Start Course'}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <BookOpen className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchTerm || filter !== 'all' ? 'No courses found' : 'No courses yet'}
            </h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || filter !== 'all' 
                ? 'Try adjusting your search or filter criteria'
                : 'Start your learning journey by enrolling in courses'
              }
            </p>
            {!searchTerm && filter === 'all' && (
              <Link
                to="/courses"
                className="btn btn-primary"
              >
                Browse Courses
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyCourses;
