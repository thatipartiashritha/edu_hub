# 🎓 EduHub - Online Learning Platform

A comprehensive full-stack online learning platform built with modern technologies.

## ✨ Features

### **Create Features:**
- **Upload Course**: Instructors can create courses with thumbnails, descriptions, pricing, and content
- **Register Student**: Student and instructor registration with profile management

### **Read Features:**
- **Browse Courses**: Advanced course browsing with filters, search, and pagination
- **Watch Lessons**: Video player with progress tracking, notes, and bookmarks
- **Check Progress**: Comprehensive progress tracking and dashboard analytics

### **Update Features:**
- **Edit Course Content**: Full course editing with content management
- **Update Student Profile**: Profile management with photo uploads and preferences

## 🏗️ Tech Stack

### **Backend:**
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Cloudinary** for file uploads
- **Express Validator** for validation

### **Frontend:**
- **React 18** with Vite.js
- **Tailwind CSS** for styling
- **React Query** for state management
- **React Router** for navigation
- **React Player** for video content
- **Framer Motion** for animations

## 🚀 Quick Start

### **Prerequisites:**
- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- Cloudinary account (for file uploads)

### **Backend Setup:**

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   ```bash
   cp config.env .env
   ```
   
   Update the following values in `.env`:
   ```env
   PORT=5001
   MONGODB_URI=mongodb://localhost:27017/eduhub
   JWT_SECRET=your_jwt_secret_key_here
   CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
   CLOUDINARY_API_KEY=your_cloudinary_api_key
   CLOUDINARY_API_SECRET=your_cloudinary_api_secret
   NODE_ENV=development
   ```

4. **Start the backend server:**
   ```bash
   npm run dev
   ```
   The backend will run on `http://localhost:5001`

### **Frontend Setup:**

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables (optional):**
   ```bash
   cp env.example .env
   ```
   
   Update `.env` if needed:
   ```env
   VITE_API_URL=http://localhost:5001/api
   VITE_APP_NAME=EduHub
   VITE_APP_VERSION=1.0.0
   ```

4. **Start the frontend development server:**
   ```bash
   npm run dev
   ```
   The frontend will run on `http://localhost:3000`

## 📁 Project Structure

```
edu_hub/
├── backend/
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── middleware/      # Custom middleware
│   ├── config.env       # Environment variables
│   └── server.js        # Main server file
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable components
│   │   ├── pages/       # Page components
│   │   ├── contexts/    # React contexts
│   │   ├── utils/       # Utility functions
│   │   └── main.jsx     # Entry point
│   ├── public/          # Static assets
│   ├── index.html       # HTML template
│   └── vite.config.js   # Vite configuration
└── README.md
```

## 🎯 Key Features

### **For Students:**
- Course browsing and enrollment
- Video lesson player with progress tracking
- Notes and bookmarks system
- Progress dashboard and analytics
- Profile management

### **For Instructors:**
- Course creation and management
- Content upload (videos, images, documents)
- Student progress monitoring
- Course publishing/unpublishing

### **For Both:**
- User authentication and authorization
- Responsive design for all devices
- Real-time progress tracking
- Modern, intuitive UI/UX

## 🔧 Development

### **Backend Commands:**
```bash
npm run dev      # Start development server
npm start        # Start production server
npm test         # Run tests
```

### **Frontend Commands:**
```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

## 🌐 API Endpoints

### **Authentication:**
- `POST /api/auth/register/student` - Student registration
- `POST /api/auth/register/instructor` - Instructor registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - User logout

### **Courses:**
- `GET /api/courses` - Get all courses
- `GET /api/courses/:id` - Get single course
- `POST /api/courses` - Create course (instructor)
- `PUT /api/courses/:id` - Update course (instructor)
- `DELETE /api/courses/:id` - Delete course (instructor)
- `PATCH /api/courses/:id/publish` - Publish/unpublish course

### **Lessons:**
- `GET /api/lessons/course/:courseId` - Get course lessons
- `GET /api/lessons/:id` - Get single lesson
- `POST /api/lessons` - Create lesson (instructor)
- `PUT /api/lessons/:id` - Update lesson (instructor)
- `DELETE /api/lessons/:id` - Delete lesson (instructor)

### **Students:**
- `GET /api/students/profile` - Get student profile
- `PUT /api/students/profile` - Update student profile
- `POST /api/students/enroll/:courseId` - Enroll in course
- `DELETE /api/students/enroll/:courseId` - Unenroll from course
- `GET /api/students/courses` - Get enrolled courses
- `GET /api/students/dashboard` - Get dashboard data

### **Progress:**
- `POST /api/progress/lesson/:lessonId` - Update lesson progress
- `GET /api/progress/lesson/:lessonId` - Get lesson progress
- `GET /api/progress/course/:courseId` - Get course progress
- `POST /api/progress/quiz/:lessonId` - Submit quiz
- `POST /api/progress/notes/:lessonId` - Add note
- `POST /api/progress/bookmarks/:lessonId` - Add bookmark

## 🚀 Deployment

### **Backend Deployment:**
1. Set up MongoDB Atlas or use a cloud MongoDB service
2. Configure environment variables for production
3. Deploy to platforms like Heroku, Railway, or DigitalOcean

### **Frontend Deployment:**
1. Build the production version: `npm run build`
2. Deploy the `dist` folder to platforms like Vercel, Netlify, or AWS S3

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📞 Support

For support, email support@eduhub.com or create an issue in the repository.
