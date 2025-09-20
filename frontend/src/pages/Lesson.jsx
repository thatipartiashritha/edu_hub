import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { api, endpoints } from '../utils/api';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Bookmark, 
  MessageSquare,
  CheckCircle,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';
import ReactPlayer from 'react-player';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const Lesson = () => {
  const { id: courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [note, setNote] = useState('');
  const [bookmarkTitle, setBookmarkTitle] = useState('');

  const { data: course, isLoading: courseLoading } = useQuery(
    ['course', courseId],
    () => api.get(endpoints.course(courseId)),
    {
      select: (data) => data.data.data,
      enabled: !!courseId
    }
  );

  const { data: lesson, isLoading: lessonLoading } = useQuery(
    ['lesson', lessonId],
    () => api.get(endpoints.lesson(lessonId)),
    {
      select: (data) => data.data.data,
      enabled: !!lessonId
    }
  );

  const { data: progress } = useQuery(
    ['lesson-progress', lessonId],
    () => api.get(endpoints.lessonProgress(lessonId)),
    {
      select: (data) => data.data.data,
      enabled: !!lessonId
    }
  );

  const updateProgressMutation = useMutation(
    (data) => api.post(endpoints.lessonProgress(lessonId), data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['lesson-progress', lessonId]);
        queryClient.invalidateQueries(['course-progress', courseId]);
      }
    }
  );

  const addNoteMutation = useMutation(
    (data) => api.post(endpoints.addNote(lessonId), data),
    {
      onSuccess: () => {
        toast.success('Note added successfully!');
        setNote('');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to add note');
      }
    }
  );

  const addBookmarkMutation = useMutation(
    (data) => api.post(endpoints.addBookmark(lessonId), data),
    {
      onSuccess: () => {
        toast.success('Bookmark added successfully!');
        setBookmarkTitle('');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to add bookmark');
      }
    }
  );

  const completeLessonMutation = useMutation(
    () => api.post(endpoints.lessonProgress(lessonId), {
      status: 'completed',
      completionPercentage: 100
    }),
    {
      onSuccess: () => {
        toast.success('Lesson completed!');
        queryClient.invalidateQueries(['lesson-progress', lessonId]);
        queryClient.invalidateQueries(['course-progress', courseId]);
      }
    }
  );

  useEffect(() => {
    if (progress?.lastPosition) {
      setCurrentTime(progress.lastPosition);
    }
  }, [progress]);

  const handleProgress = (state) => {
    setCurrentTime(state.playedSeconds);
    setDuration(state.loadedSeconds);
    
    // Update progress every 10 seconds
    if (Math.floor(state.playedSeconds) % 10 === 0) {
      updateProgressMutation.mutate({
        status: 'in_progress',
        completionPercentage: Math.round((state.playedSeconds / duration) * 100),
        timeSpent: state.playedSeconds,
        lastPosition: state.playedSeconds
      });
    }
  };

  const handleSeek = (seconds) => {
    setCurrentTime(seconds);
  };

  const handleComplete = () => {
    completeLessonMutation.mutate();
  };

  const handleAddNote = () => {
    if (note.trim()) {
      addNoteMutation.mutate({
        content: note,
        timestamp: Math.floor(currentTime)
      });
    }
  };

  const handleAddBookmark = () => {
    if (bookmarkTitle.trim()) {
      addBookmarkMutation.mutate({
        title: bookmarkTitle,
        timestamp: Math.floor(currentTime)
      });
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getCurrentLessonIndex = () => {
    return course?.lessons?.findIndex(l => l._id === lessonId) || 0;
  };

  const getNextLesson = () => {
    const currentIndex = getCurrentLessonIndex();
    return course?.lessons?.[currentIndex + 1];
  };

  const getPrevLesson = () => {
    const currentIndex = getCurrentLessonIndex();
    return course?.lessons?.[currentIndex - 1];
  };

  if (courseLoading || lessonLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!course || !lesson) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Lesson not found</h1>
          <button
            onClick={() => navigate(`/courses/${courseId}`)}
            className="btn btn-primary"
          >
            Back to Course
          </button>
        </div>
      </div>
    );
  }

  const currentIndex = getCurrentLessonIndex();
  const nextLesson = getNextLesson();
  const prevLesson = getPrevLesson();

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Video Player */}
      <div className="relative bg-black">
        <div className="aspect-video">
          <ReactPlayer
            url={lesson.content.videoUrl}
            playing={isPlaying}
            volume={isMuted ? 0 : volume}
            onProgress={handleProgress}
            onSeek={handleSeek}
            width="100%"
            height="100%"
            controls={false}
          />
        </div>

        {/* Custom Controls */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4">
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="p-2 hover:bg-white/20 rounded-full"
              >
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
              </button>
              
              <div className="flex items-center space-x-2">
                <span className="text-sm">{formatTime(currentTime)}</span>
                <div className="w-64 bg-gray-600 rounded-full h-1">
                  <div 
                    className="bg-white h-1 rounded-full"
                    style={{ width: `${(currentTime / duration) * 100}%` }}
                  ></div>
                </div>
                <span className="text-sm">{formatTime(duration)}</span>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="p-2 hover:bg-white/20 rounded-full"
              >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              
              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="p-2 hover:bg-white/20 rounded-full"
              >
                <Maximize className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Main Content */}
        <div className="flex-1 bg-white">
          <div className="p-6">
            {/* Lesson Header */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => navigate(`/courses/${courseId}`)}
                  className="flex items-center text-gray-600 hover:text-gray-900"
                >
                  <ArrowLeft className="w-5 h-5 mr-2" />
                  Back to Course
                </button>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setShowNotes(!showNotes)}
                    className="btn btn-outline btn-sm"
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Notes
                  </button>
                  <button
                    onClick={handleComplete}
                    className="btn btn-primary btn-sm"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Complete Lesson
                  </button>
                </div>
              </div>

              <h1 className="text-2xl font-bold text-gray-900 mb-2">{lesson.title}</h1>
              <p className="text-gray-600">{lesson.description}</p>
            </div>

            {/* Lesson Content */}
            {lesson.type === 'text' && (
              <div className="prose max-w-none">
                <div dangerouslySetInnerHTML={{ __html: lesson.content.textContent }} />
              </div>
            )}

            {/* Navigation */}
            <div className="mt-8 pt-6 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  {prevLesson ? (
                    <button
                      onClick={() => navigate(`/courses/${courseId}/lesson/${prevLesson._id}`)}
                      className="flex items-center text-gray-600 hover:text-gray-900"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Previous: {prevLesson.title}
                    </button>
                  ) : (
                    <div></div>
                  )}
                </div>
                
                <div className="text-center">
                  <p className="text-sm text-gray-600">
                    Lesson {currentIndex + 1} of {course.lessons?.length}
                  </p>
                </div>

                <div>
                  {nextLesson ? (
                    <button
                      onClick={() => navigate(`/courses/${courseId}/lesson/${nextLesson._id}`)}
                      className="flex items-center text-gray-600 hover:text-gray-900"
                    >
                      Next: {nextLesson.title}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </button>
                  ) : (
                    <div></div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-80 bg-gray-50 border-l border-gray-200">
          <div className="p-4">
            <h3 className="font-semibold text-gray-900 mb-4">Course Content</h3>
            
            <div className="space-y-2">
              {course.lessons?.map((l, index) => (
                <div
                  key={l._id}
                  className={`p-3 rounded-lg cursor-pointer transition-colors ${
                    l._id === lessonId
                      ? 'bg-primary-100 text-primary-700'
                      : 'hover:bg-gray-100'
                  }`}
                  onClick={() => navigate(`/courses/${courseId}/lesson/${l._id}`)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center mr-3">
                        <span className="text-sm font-medium">{index + 1}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium">{l.title}</p>
                        <p className="text-xs text-gray-500">{l.type} • {Math.floor(l.duration || 0)}m</p>
                      </div>
                    </div>
                    {l._id === lessonId && (
                      <Play className="w-4 h-4" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Notes Section */}
          {showNotes && (
            <div className="border-t border-gray-200 p-4">
              <h3 className="font-semibold text-gray-900 mb-4">Notes</h3>
              
              <div className="space-y-4">
                <div>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add a note at this timestamp..."
                    className="input text-sm"
                    rows={3}
                  />
                  <button
                    onClick={handleAddNote}
                    disabled={!note.trim() || addNoteMutation.isLoading}
                    className="btn btn-primary btn-sm w-full mt-2"
                  >
                    Add Note
                  </button>
                </div>

                <div>
                  <input
                    type="text"
                    value={bookmarkTitle}
                    onChange={(e) => setBookmarkTitle(e.target.value)}
                    placeholder="Bookmark title..."
                    className="input text-sm"
                  />
                  <button
                    onClick={handleAddBookmark}
                    disabled={!bookmarkTitle.trim() || addBookmarkMutation.isLoading}
                    className="btn btn-outline btn-sm w-full mt-2"
                  >
                    <Bookmark className="w-4 h-4 mr-2" />
                    Add Bookmark
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Lesson;
