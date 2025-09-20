import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Clock, Users, Play } from 'lucide-react';

const CourseCard = ({ course, showInstructor = true }) => {
  const {
    _id,
    title,
    description,
    thumbnail,
    instructor,
    category,
    level,
    price,
    currency = 'USD',
    duration,
    rating,
    enrollmentCount,
    isFree
  } = course;

  const formatPrice = (price, currency) => {
    if (isFree) return 'Free';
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

  return (
    <div className="course-card bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
      <Link to={`/courses/${_id}`}>
        <div className="relative">
          <img
            src={thumbnail || '/api/placeholder/300/200'}
            alt={title}
            className="w-full h-48 object-cover"
          />
          <div className="absolute top-2 left-2">
            <span className="bg-primary-600 text-white text-xs font-medium px-2 py-1 rounded">
              {category}
            </span>
          </div>
          <div className="absolute top-2 right-2">
            <span className="bg-white text-gray-900 text-xs font-medium px-2 py-1 rounded shadow">
              {level}
            </span>
          </div>
        </div>
      </Link>

      <div className="p-6">
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900 line-clamp-2 mb-2">
            <Link to={`/courses/${_id}`} className="hover:text-primary-600">
              {title}
            </Link>
          </h3>
        </div>

        <p className="text-gray-600 text-sm line-clamp-2 mb-4">
          {description}
        </p>

        {showInstructor && instructor && (
          <div className="flex items-center mb-4">
            <img
              src={instructor.profilePicture || '/api/placeholder/32/32'}
              alt={instructor.firstName}
              className="w-8 h-8 rounded-full mr-3"
            />
            <div>
              <p className="text-sm font-medium text-gray-900">
                {instructor.firstName} {instructor.lastName}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
          <div className="flex items-center">
            <Star className="w-4 h-4 text-yellow-400 mr-1" />
            <span className="font-medium">{rating.average.toFixed(1)}</span>
            <span className="ml-1">({rating.count})</span>
          </div>
          <div className="flex items-center">
            <Clock className="w-4 h-4 mr-1" />
            <span>{formatDuration(duration)}</span>
          </div>
          <div className="flex items-center">
            <Users className="w-4 h-4 mr-1" />
            <span>{enrollmentCount}</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-2xl font-bold text-gray-900">
            {formatPrice(price, currency)}
          </div>
          <Link
            to={`/courses/${_id}`}
            className="btn btn-primary btn-sm flex items-center"
          >
            <Play className="w-4 h-4 mr-1" />
            View Course
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CourseCard;
