import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { api, endpoints } from '../utils/api';
import { Upload, X, Plus, Trash2, Eye, Save } from 'lucide-react';
import toast from 'react-hot-toast';

const EditCourse = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('basic');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    shortDescription: '',
    category: '',
    level: '',
    price: '',
    currency: 'USD',
    duration: '',
    tags: [],
    requirements: [],
    learningOutcomes: [],
    language: 'English',
    isFree: false
  });
  const [thumbnail, setThumbnail] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const { data: course, isLoading: courseLoading } = useQuery(
    ['course', id],
    () => api.get(endpoints.course(id)),
    {
      select: (data) => data.data.data,
      enabled: !!id
    }
  );

  const updateCourseMutation = useMutation(
    (data) => {
      const formDataToSend = new FormData();
      Object.keys(data).forEach(key => {
        if (data[key] !== null && data[key] !== undefined) {
          if (Array.isArray(data[key])) {
            formDataToSend.append(key, JSON.stringify(data[key]));
          } else {
            formDataToSend.append(key, data[key]);
          }
        }
      });
      if (thumbnail) {
        formDataToSend.append('thumbnail', thumbnail);
      }
      return api.put(endpoints.updateCourse(id), formDataToSend);
    },
    {
      onSuccess: () => {
        toast.success('Course updated successfully!');
        queryClient.invalidateQueries(['course', id]);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to update course');
      }
    }
  );

  const publishMutation = useMutation(
    () => api.patch(endpoints.publishCourse(id)),
    {
      onSuccess: () => {
        toast.success(`Course ${course?.isPublished ? 'unpublished' : 'published'} successfully!`);
        queryClient.invalidateQueries(['course', id]);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to update course status');
      }
    }
  );

  useEffect(() => {
    if (course) {
      setFormData({
        title: course.title || '',
        description: course.description || '',
        shortDescription: course.shortDescription || '',
        category: course.category || '',
        level: course.level || '',
        price: course.price || '',
        currency: course.currency || 'USD',
        duration: course.duration || '',
        tags: course.tags || [],
        requirements: course.requirements || [],
        learningOutcomes: course.learningOutcomes || [],
        language: course.language || 'English',
        isFree: course.isFree || false
      });
      setThumbnailPreview(course.thumbnail);
    }
  }, [course]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleArrayChange = (name, value) => {
    const array = value.split(',').map(item => item.trim()).filter(item => item);
    setFormData({
      ...formData,
      [name]: array
    });
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setThumbnail(file);
      setThumbnailPreview(URL.createObjectURL(file));
    }
  };

  const removeThumbnail = () => {
    setThumbnail(null);
    setThumbnailPreview(null);
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      await updateCourseMutation.mutateAsync(formData);
    } catch (error) {
      console.error('Update course error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePublish = () => {
    publishMutation.mutate();
  };

  if (courseLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Course not found</h1>
          <button
            onClick={() => navigate('/dashboard')}
            className="btn btn-primary"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const categories = [
    'Programming', 'Design', 'Business', 'Marketing', 'Data Science',
    'Language', 'Photography', 'Music', 'Writing', 'Other'
  ];

  const levels = ['Beginner', 'Intermediate', 'Advanced'];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Edit Course</h1>
              <p className="text-gray-600">{course.title}</p>
            </div>
            <div className="flex space-x-4">
              <button
                onClick={handlePublish}
                disabled={publishMutation.isLoading}
                className={`btn ${course.isPublished ? 'btn-outline' : 'btn-primary'}`}
              >
                {publishMutation.isLoading ? 'Updating...' : course.isPublished ? 'Unpublish' : 'Publish'}
              </button>
              <button
                onClick={handleSave}
                disabled={isLoading}
                className="btn btn-primary flex items-center"
              >
                <Save className="w-4 h-4 mr-2" />
                {isLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <nav className="space-y-2">
                {[
                  { id: 'basic', name: 'Basic Info', icon: '📝' },
                  { id: 'content', name: 'Content', icon: '📚' },
                  { id: 'settings', name: 'Settings', icon: '⚙️' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? 'bg-primary-100 text-primary-700'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    <span className="mr-2">{tab.icon}</span>
                    {tab.name}
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {activeTab === 'basic' && (
              <div className="space-y-6">
                {/* Course Information */}
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-6">Course Information</h2>
                  
                  <div className="space-y-6">
                    <div>
                      <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                        Course Title *
                      </label>
                      <input
                        type="text"
                        id="title"
                        name="title"
                        required
                        value={formData.title}
                        onChange={handleChange}
                        className="input"
                        placeholder="Enter course title"
                      />
                    </div>

                    <div>
                      <label htmlFor="shortDescription" className="block text-sm font-medium text-gray-700 mb-2">
                        Short Description
                      </label>
                      <input
                        type="text"
                        id="shortDescription"
                        name="shortDescription"
                        value={formData.shortDescription}
                        onChange={handleChange}
                        className="input"
                        placeholder="Brief description (max 200 characters)"
                        maxLength={200}
                      />
                    </div>

                    <div>
                      <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                        Course Description *
                      </label>
                      <textarea
                        id="description"
                        name="description"
                        rows={4}
                        required
                        value={formData.description}
                        onChange={handleChange}
                        className="input"
                        placeholder="Describe what students will learn in this course"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
                          Category *
                        </label>
                        <select
                          id="category"
                          name="category"
                          required
                          value={formData.category}
                          onChange={handleChange}
                          className="input"
                        >
                          <option value="">Select a category</option>
                          {categories.map(category => (
                            <option key={category} value={category}>{category}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="level" className="block text-sm font-medium text-gray-700 mb-2">
                          Level *
                        </label>
                        <select
                          id="level"
                          name="level"
                          required
                          value={formData.level}
                          onChange={handleChange}
                          className="input"
                        >
                          <option value="">Select a level</option>
                          {levels.map(level => (
                            <option key={level} value={level}>{level}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div>
                        <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-2">
                          Price *
                        </label>
                        <input
                          type="number"
                          id="price"
                          name="price"
                          required
                          min="0"
                          step="0.01"
                          value={formData.price}
                          onChange={handleChange}
                          className="input"
                          placeholder="0.00"
                          disabled={formData.isFree}
                        />
                      </div>

                      <div>
                        <label htmlFor="currency" className="block text-sm font-medium text-gray-700 mb-2">
                          Currency
                        </label>
                        <select
                          id="currency"
                          name="currency"
                          value={formData.currency}
                          onChange={handleChange}
                          className="input"
                          disabled={formData.isFree}
                        >
                          <option value="USD">USD</option>
                          <option value="EUR">EUR</option>
                          <option value="GBP">GBP</option>
                          <option value="INR">INR</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-2">
                          Duration (minutes) *
                        </label>
                        <input
                          type="number"
                          id="duration"
                          name="duration"
                          required
                          min="1"
                          value={formData.duration}
                          onChange={handleChange}
                          className="input"
                          placeholder="60"
                        />
                      </div>
                    </div>

                    <div className="flex items-center">
                      <input
                        id="isFree"
                        name="isFree"
                        type="checkbox"
                        checked={formData.isFree}
                        onChange={handleChange}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <label htmlFor="isFree" className="ml-2 block text-sm text-gray-900">
                        This is a free course
                      </label>
                    </div>
                  </div>
                </div>

                {/* Course Thumbnail */}
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-6">Course Thumbnail</h2>
                  
                  <div className="space-y-4">
                    {thumbnailPreview ? (
                      <div className="relative">
                        <img
                          src={thumbnailPreview}
                          alt="Course thumbnail preview"
                          className="w-full h-48 object-cover rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={removeThumbnail}
                          className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                        <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600 mb-4">Upload a course thumbnail</p>
                        <label className="btn btn-outline cursor-pointer">
                          <Upload className="w-4 h-4 mr-2" />
                          Choose File
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleThumbnailChange}
                            className="hidden"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'content' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold text-gray-900">Course Content</h2>
                    <button className="btn btn-primary btn-sm">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Lesson
                    </button>
                  </div>
                  
                  <div className="text-center py-8">
                    <p className="text-gray-600">No lessons yet</p>
                    <p className="text-sm text-gray-500 mt-2">Add your first lesson to get started</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-6">Course Settings</h2>
                  
                  <div className="space-y-6">
                    <div>
                      <label htmlFor="language" className="block text-sm font-medium text-gray-700 mb-2">
                        Language
                      </label>
                      <select
                        id="language"
                        name="language"
                        value={formData.language}
                        onChange={handleChange}
                        className="input"
                      >
                        <option value="English">English</option>
                        <option value="Spanish">Spanish</option>
                        <option value="French">French</option>
                        <option value="German">German</option>
                        <option value="Chinese">Chinese</option>
                        <option value="Japanese">Japanese</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-2">
                        Tags
                      </label>
                      <input
                        type="text"
                        id="tags"
                        name="tags"
                        value={formData.tags.join(', ')}
                        onChange={(e) => handleArrayChange('tags', e.target.value)}
                        className="input"
                        placeholder="e.g., javascript, react, web development"
                      />
                      <p className="mt-1 text-sm text-gray-500">Separate tags with commas</p>
                    </div>

                    <div>
                      <label htmlFor="requirements" className="block text-sm font-medium text-gray-700 mb-2">
                        Prerequisites
                      </label>
                      <input
                        type="text"
                        id="requirements"
                        name="requirements"
                        value={formData.requirements.join(', ')}
                        onChange={(e) => handleArrayChange('requirements', e.target.value)}
                        className="input"
                        placeholder="e.g., Basic HTML knowledge, Computer with internet connection"
                      />
                      <p className="mt-1 text-sm text-gray-500">Separate requirements with commas</p>
                    </div>

                    <div>
                      <label htmlFor="learningOutcomes" className="block text-sm font-medium text-gray-700 mb-2">
                        What students will learn
                      </label>
                      <input
                        type="text"
                        id="learningOutcomes"
                        name="learningOutcomes"
                        value={formData.learningOutcomes.join(', ')}
                        onChange={(e) => handleArrayChange('learningOutcomes', e.target.value)}
                        className="input"
                        placeholder="e.g., Build responsive websites, Use modern JavaScript features, Deploy applications"
                      />
                      <p className="mt-1 text-sm text-gray-500">Separate outcomes with commas</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditCourse;
