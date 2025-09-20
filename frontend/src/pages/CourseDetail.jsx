import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { api, endpoints } from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import { 
  Star, 
  Clock, 
  Users, 
  Play, 
  BookOpen, 
  CheckCircle,
  ArrowLeft,
  Heart,
  Share2
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const CourseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview');

  const { data: course, isLoading } = useQuery(
    ['course', id],
    () => api.get(endpoints.course(id)),
    {
      select: (data) => data.data.data,
      enabled: !!id
    }
  );

  const enrollMutation = useMutation(
    () => api.post(endpoints.enrollCourse(id)),
    {
      onSuccess: () => {
        toast.success('Successfully enrolled in course!');
        queryClient.invalidateQueries(['course', id]);
        queryClient.invalidateQueries('dashboard');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to enroll in course');
      }
    }
  );

  const unenrollMutation = useMutation(
    () => api.delete(endpoints.unenrollCourse(id)),
    {
      onSuccess: () => {
        toast.success('Successfully unenrolled from course');
        queryClient.invalidateQueries(['course', id]);
        queryClient.invalidateQueries('dashboard');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to unenroll from course');
      }
    }
  );

  const isEnrolled = user?.enrolledCourses?.some(
    enrollment => enrollment.course._id === id
  );

  const handleEnroll = () => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/courses/${id}` } } });
      return;
    }
    enrollMutation.mutate();
  };

  const handleUnenroll = () => {
    unenrollMutation.mutate();
  };

  const formatPrice = (price, currency) => {
    if (course?.isFree) return 'Free';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(price);
  };

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Course not found</h1>
          <button
            onClick={() => navigate('/courses')}
            className="btn btn-primary"
          >
            Back to Courses
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate('/courses')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Courses
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Course Header */}
            <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="bg-primary-100 text-primary-800 text-sm font-medium px-2.5 py-0.5 rounded">
                      {course.category}
                    </span>
                    <span className="bg-gray-100 text-gray-800 text-sm font-medium px-2.5 py-0.5 rounded">
                      {course.level}
                    </span>
                  </div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">{course.title}</h1>
                  <p className="text-gray-600 text-lg">{course.description}</p>
                </div>
                <div className="flex space-x-2 ml-4">
                  <button className="p-2 text-gray-400 hover:text-gray-600">
                    <Heart className="w-5 h-5" />
                  </button>
                  <button className="p-2 text-gray-400 hover:text-gray-600">
                    <Share2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Course Stats */}
              <div className="flex items-center space-x-6 text-sm text-gray-600">
                <div className="flex items-center">
                  <Star className="w-4 h-4 text-yellow-400 mr-1" />
                  <span className="font-medium">{course.rating.average.toFixed(1)}</span>
                  <span className="ml-1">({course.rating.count} reviews)</span>
                </div>
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-1" />
                  <span>{formatDuration(course.duration)}</span>
                </div>
                <div className="flex items-center">
                  <Users className="w-4 h-4 mr-1" />
                  <span>{course.enrollmentCount} students</span>
                </div>
                <div className="flex items-center">
                  <BookOpen className="w-4 h-4 mr-1" />
                  <span>{course.lessons?.length || 0} lessons</span>
                </div>
              </div>
            </div>

            {/* Course Tabs */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="border-b border-gray-200">
                <nav className="flex space-x-8 px-6">
                  {['overview', 'curriculum', 'instructor', 'reviews'].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`py-4 px-1 border-b-2 font-medium text-sm capitalize ${
                        activeTab === tab
                          ? 'border-primary-500 text-primary-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="p-6">
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">What you'll learn</h3>
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {course.learningOutcomes?.map((outcome, index) => (
                          <li key={index} className="flex items-start">
                            <CheckCircle className="w-5 h-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                            <span className="text-gray-700">{outcome}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {course.requirements && course.requirements.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Requirements</h3>
                        <ul className="space-y-1">
                          {course.requirements.map((req, index) => (
                            <li key={index} className="flex items-start">
                              <span className="w-2 h-2 bg-gray-400 rounded-full mr-3 mt-2 flex-shrink-0"></span>
                              <span className="text-gray-700">{req}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {course.description && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Description</h3>
                        <p className="text-gray-700 leading-relaxed">{course.description}</p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'curriculum' && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Curriculum</h3>
                    <div className="space-y-2">
                      {course.lessons?.map((lesson, index) => (
                        <div key={lesson._id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center">
                            <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center mr-3">
                              <span className="text-sm font-medium text-gray-600">{index + 1}</span>
                            </div>
                            <div>
                              <h4 className="font-medium text-gray-900">{lesson.title}</h4>
                              <p className="text-sm text-gray-600">{lesson.type} • {formatDuration(lesson.duration || 0)}</p>
                            </div>
                          </div>
                          {isEnrolled && (
                            <button className="text-primary-600 hover:text-primary-700">
                              <Play className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'instructor' && course.instructor && (
                  <div className="flex items-start space-x-6">
                    <img
                      src={course.instructor.profilePicture || '/api/placeholder/80/80'}
                      alt={course.instructor.firstName}
                      className="w-20 h-20 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">
                        {course.instructor.firstName} {course.instructor.lastName}
                      </h3>
                      <p className="text-gray-600 mb-4">{course.instructor.bio}</p>
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Star className="w-4 h-4 text-yellow-400 mr-1" />
                          <span>{course.instructor.rating.average.toFixed(1)} Instructor Rating</span>
                        </div>
                        <div>
                          {course.instructor.totalStudents} Students
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'reviews' && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Student Reviews</h3>
                    <div className="text-center py-8">
                      <p className="text-gray-600">No reviews yet</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Course Card */}
            <div className="bg-white rounded-lg shadow-sm border p-6 sticky top-6">
              <div className="text-center mb-6">
                <img
                  src={course.thumbnail || '/api/placeholder/300/200'}
                  alt={course.title}
                  className="w-full h-48 object-cover rounded-lg mb-4"
                />
                <div className="text-3xl font-bold text-gray-900 mb-2">
                  {formatPrice(course.price, course.currency)}
                </div>
                {course.isFree && (
                  <div className="text-sm text-gray-600">Free Course</div>
                )}
              </div>

              <div className="space-y-4">
                {isEnrolled ? (
                  <div className="space-y-3">
                    <button
                      onClick={() => navigate(`/courses/${id}/lesson/${course.lessons?.[0]?._id}`)}
                      className="btn btn-primary btn-lg w-full"
                    >
                      <Play className="w-5 h-5 mr-2" />
                      Continue Learning
                    </button>
                    <button
                      onClick={handleUnenroll}
                      disabled={unenrollMutation.isLoading}
                      className="btn btn-outline w-full"
                    >
                      {unenrollMutation.isLoading ? 'Unenrolling...' : 'Unenroll'}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleEnroll}
                    disabled={enrollMutation.isLoading}
                    className="btn btn-primary btn-lg w-full"
                  >
                    {enrollMutation.isLoading ? 'Enrolling...' : 'Enroll Now'}
                  </button>
                )}

                <div className="text-center text-sm text-gray-600">
                  <p>30-day money-back guarantee</p>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <h4 className="font-medium text-gray-900 mb-3">This course includes:</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                    {formatDuration(course.duration)} of video content
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                    {course.lessons?.length || 0} lessons
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                    Certificate of completion
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                    Lifetime access
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseDetail;
