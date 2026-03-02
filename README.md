# LoupeNet Backend API

A complete, production-ready Instagram-like social media backend built with Node.js, Express, MongoDB, and Socket.IO.

## Features

### Authentication
- ✅ User signup & login with JWT tokens
- ✅ Access & refresh token management
- ✅ Email verification
- ✅ Password reset functionality
- ✅ Rate limiting on auth endpoints
- ✅ Secure cookie handling

### User Management
- ✅ User profiles with avatars (S3 upload)
- ✅ Privacy settings (public/private accounts)
- ✅ Username availability checking
- ✅ User search functionality
- ✅ Profile statistics

### Posts System
- ✅ Create posts with multiple media (images/videos)
- ✅ Like/unlike posts
- ✅ Comments with nested replies
- ✅ Save posts
- ✅ Hashtag tagging
- ✅ Location tagging
- ✅ Cursor-based pagination

### Stories & Reels
- ✅ Auto-expiring stories (24 hours)
- ✅ Story view tracking
- ✅ Reel uploads with music & effects
- ✅ Reel likes, shares, and saves
- ✅ Video thumbnail generation

### Follow System
- ✅ Follow/unfollow users
- ✅ Block/unblock users
- ✅ Follower/following lists
- ✅ User blocking system

### Feed APIs
- ✅ Following feed (paginated)
- ✅ Recommended feed
- ✅ Explore feed
- ✅ Trending hashtags
- ✅ Hashtag search

### Notifications
- ✅ Real-time notifications with Socket.IO
- ✅ Notification types: like, comment, follow, mention, view
- ✅ Mark as read functionality
- ✅ Unread count tracking

### Media Management
- ✅ Multer for file uploads
- ✅ AWS S3 integration
- ✅ Thumbnail generation with Sharp
- ✅ File validation and sanitization

### Security
- ✅ Helmet for security headers
- ✅ CORS configuration
- ✅ XSS input sanitization
- ✅ Rate limiting (global + per-endpoint)
- ✅ MongoDB injection prevention
- ✅ Secure password hashing with bcryptjs

### DevOps
- ✅ Docker & Docker Compose setup
- ✅ MongoDB with persistent volumes
- ✅ Health checks
- ✅ Environment-based configuration
- ✅ Comprehensive error handling

## Project Structure

```
src/
├── config/
│   ├── config.js           # Configuration management
│   └── database.js         # MongoDB connection
├── models/
│   ├── User.js             # User schema
│   ├── Post.js             # Post schema
│   ├── Comment.js          # Comment schema
│   ├── Story.js            # Story schema
│   ├── Reel.js             # Reel schema
│   ├── Notification.js     # Notification schema
│   ├── Message.js          # Message schema
│   └── Conversation.js     # Conversation schema
├── controllers/
│   ├── authController.js   # Auth logic
│   ├── userController.js   # User profile logic
│   ├── postController.js   # Post CRUD logic
│   ├── commentController.js# Comment logic
│   ├── storyController.js  # Story logic
│   ├── reelController.js   # Reel logic
│   ├── followController.js # Follow logic
│   ├── feedController.js   # Feed logic
│   └── notificationController.js # Notification logic
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── postRoutes.js
│   ├── storyRoutes.js
│   ├── reelRoutes.js
│   ├── followRoutes.js
│   ├── feedRoutes.js
│   ├── commentRoutes.js
│   └── notificationRoutes.js
├── middleware/
│   ├── auth.js             # JWT authentication
│   ├── errorHandler.js     # Error handling
│   └── rateLimiter.js      # Rate limiting
├── utils/
│   ├── AppError.js         # Custom error class
│   ├── tokenUtils.js       # JWT utilities
│   ├── emailService.js     # Email sending
│   ├── logger.js           # Logging utility
│   ├── validators.js       # Input validation & sanitization
│   ├── multerConfig.js     # File upload config
│   ├── s3Upload.js         # S3 upload utility
│   └── pagination.js       # Pagination helpers
├── app.js                  # Express app setup
└── index.js                # Server entry point
```

## Installation & Setup

### Prerequisites
- Node.js >= 18
- MongoDB >= 6.0
- AWS S3 Bucket (optional, for media uploads)
- SMTP credentials (for email verification)

### Local Development

1. **Clone the repository**
```bash
git clone <repo-url>
cd loupenet_backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Setup environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Start MongoDB**
```bash
# Option 1: Local MongoDB
mongod

# Option 2: Docker
docker run -d -p 27017:27017 -e MONGO_INITDB_ROOT_USERNAME=root -e MONGO_INITDB_ROOT_PASSWORD=password mongo:6.0
```

5. **Run the server**
```bash
npm run dev
```

Server will start on `http://localhost:5000`

### Docker Deployment

1. **Build and run with Docker Compose**
```bash
docker-compose up -d
```

2. **Access services**
- Backend API: `http://localhost:5000`
- MongoDB Express: `http://localhost:8081`
- MongoDB: `localhost:27017`

3. **View logs**
```bash
docker-compose logs -f backend
```

4. **Stop services**
```bash
docker-compose down
```

## API Documentation

### Authentication Endpoints

```
POST   /api/auth/signup              - Register new user
POST   /api/auth/login               - Login user
POST   /api/auth/refresh-token       - Refresh access token
POST   /api/auth/verify-email        - Verify email
POST   /api/auth/forgot-password     - Send password reset email
POST   /api/auth/reset-password      - Reset password
POST   /api/auth/logout              - Logout user
POST   /api/auth/check-username      - Check username availability
```

### User Endpoints

```
GET    /api/users/current            - Get current user profile
GET    /api/users/:userId            - Get user by ID
GET    /api/users/username/:username - Get user by username
GET    /api/users/search?query=...   - Search users
PUT    /api/users/profile            - Update profile
PUT    /api/users/avatar             - Upload avatar
PUT    /api/users/privacy            - Update privacy settings
```

### Post Endpoints

```
POST   /api/posts                    - Create post
GET    /api/posts/:postId            - Get post
PUT    /api/posts/:postId            - Update post
DELETE /api/posts/:postId            - Delete post
GET    /api/posts/user/:userId       - Get user's posts
POST   /api/posts/:postId/like       - Like post
POST   /api/posts/:postId/unlike     - Unlike post
POST   /api/posts/:postId/save       - Save post
POST   /api/posts/:postId/unsave     - Unsave post
GET    /api/posts/saved/all          - Get saved posts
```

### Comment Endpoints

```
POST   /api/posts/:postId/comments            - Add comment
GET    /api/posts/:postId/comments            - Get comments
PUT    /api/posts/:postId/comments/:commentId - Update comment
DELETE /api/posts/:postId/comments/:commentId - Delete comment
POST   /api/posts/:postId/comments/:commentId/like    - Like comment
POST   /api/posts/:postId/comments/:commentId/unlike  - Unlike comment
```

### Story Endpoints

```
POST   /api/stories                  - Upload story
GET    /api/stories                  - Get all stories
GET    /api/stories/following        - Get following stories
GET    /api/stories/user/:userId     - Get user's stories
POST   /api/stories/:storyId/view    - View story
GET    /api/stories/:storyId/viewers - Get story viewers
DELETE /api/stories/:storyId         - Delete story
```

### Reel Endpoints

```
POST   /api/reels                    - Upload reel
GET    /api/reels                    - Get reels
GET    /api/reels/following          - Get following reels
POST   /api/reels/:reelId/like       - Like reel
POST   /api/reels/:reelId/unlike     - Unlike reel
POST   /api/reels/:reelId/share      - Share reel
POST   /api/reels/:reelId/save       - Save reel
POST   /api/reels/:reelId/unsave     - Unsave reel
DELETE /api/reels/:reelId            - Delete reel
```

### Follow Endpoints

```
POST   /api/follow/:userId/follow    - Follow user
POST   /api/follow/:userId/unfollow  - Unfollow user
GET    /api/follow/:userId/followers - Get followers
GET    /api/follow/:userId/following - Get following
POST   /api/follow/:userId/block     - Block user
POST   /api/follow/:userId/unblock   - Unblock user
GET    /api/follow/block-list        - Get block list
```

### Notification Endpoints

```
GET    /api/notifications            - Get notifications
GET    /api/notifications/unread-count - Get unread count
POST   /api/notifications/:notificationId/read - Mark as read
POST   /api/notifications/read-all   - Mark all as read
DELETE /api/notifications/:notificationId - Delete notification
```

### Feed Endpoints

```
GET    /api/feed/following           - Get following feed
GET    /api/feed/recommended         - Get recommended feed
GET    /api/feed/explore             - Get explore feed
GET    /api/feed/trending-hashtags   - Get trending hashtags
GET    /api/feed/search-hashtag      - Search hashtags
```

## Authentication

All protected endpoints require an Authorization header:

```
Authorization: Bearer <access_token>
```

Tokens are obtained from login/signup:

```json
{
  "data": {
    "user": { /* user object */ },
    "accessToken": "eyJ0eXAiOiJKV1QiLCJhbGc...",
    "refreshToken": "eyJ0eXAiOiJKV1QiLCJhbGc..."
  }
}
```

## Environment Variables

See `.env.example` for all required variables:

```bash
# Essential
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/loupenet

# JWT Secrets (change in production!)
JWT_ACCESS_SECRET=your_super_secret_access_token_key_change_this
JWT_REFRESH_SECRET=your_super_secret_refresh_token_key_change_this
JWT_EMAIL_VERIFY_SECRET=your_email_verification_secret_change_this
JWT_RESET_PASSWORD_SECRET=your_password_reset_secret_change_this

# Email (Gmail recommended)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM_EMAIL=noreply@loupenet.com

# AWS S3 (for media storage)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_S3_BUCKET=loupenet-media

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8000
```

## Production Deployment

### Using Docker Compose

1. **Update environment variables in `docker-compose.yml`**

2. **Set secure JWT secrets and email credentials**

3. **Deploy**
```bash
docker-compose -f docker-compose.yml up -d
```

### Using Cloud Platforms

#### AWS EC2
1. Launch an EC2 instance (Ubuntu 22.04)
2. Install Docker and Docker Compose
3. Clone repository and run docker-compose up

#### Heroku (Traditional Node.js)
1. Create Heroku app
2. Set environment variables
3. Deploy with Git

#### Railway.app
1. Connect GitHub repository
2. Set environment variables
3. Deploy automatically

### Production Checklist

- [ ] Set NODE_ENV=production
- [ ] Use strong, random JWT secrets
- [ ] Configure MongoDB authentication
- [ ] Setup AWS S3 bucket with proper permissions
- [ ] Configure email service (SMTP)
- [ ] Enable HTTPS/SSL
- [ ] Setup monitoring and logging
- [ ] Configure CDN for media files
- [ ] Setup database backups
- [ ] Configure rate limiting appropriately
- [ ] Setup error tracking (Sentry, etc.)
- [ ] Enable CORS for frontend domain only
- [ ] Use secure cookies (SECURE_COOKIES=true)

## Testing

Run tests with Jest:

```bash
npm test                  # Run all tests
npm run test:watch      # Run in watch mode
npm run test:coverage   # Generate coverage report
```

Example test files:
- `src/tests/auth.test.js`
- `src/tests/posts.test.js`
- `src/tests/users.test.js`

## Performance Optimization

### Database Indexing
All models include proper MongoDB indexes for:
- User searches by email, username
- Post queries by author and creation date
- Follower/following relationships
- Hashtag searches

### Pagination
- Cursor-based pagination for feeds (more efficient)
- Offset-based pagination for lists
- Configurable page sizes with limits

### Caching Strategies (Future)
- Redis for session storage
- Cache frequently accessed users
- Cache trending hashtags (updated hourly)

### Media Optimization
- Image compression with Sharp
- Thumbnail generation
- S3 CloudFront CDN integration

## Socket.IO Real-Time Features

### Connected Socket Events

```javascript
// Join user socket
socket.emit('join', userId);

// Listen for real-time notifications
socket.on('notification', (notification) => {
  // Handle notification
});

// Disconnect
socket.on('disconnect', () => {
  // User went offline
});
```

### Example: Real-time Like Notification

When a user likes a post, a notification is sent via Socket.IO to the post author if they're online.

## Common Issues & Fixes

### MongoDB Connection Issues
```bash
# Check if MongoDB is running
mongosh

# Reset connection string in .env
MONGODB_URI=mongodb://localhost:27017/loupenet
```

### CORS Errors
```bash
# Add your frontend URL to ALLOWED_ORIGINS
ALLOWED_ORIGINS=http://localhost:3000,https://yourfrontend.com
```

### S3 Upload Issues
```bash
# Verify AWS credentials
# Check bucket exists and permissions allow public-read
# Verify CORS configuration on S3 bucket
```

### Email Not Sending
```bash
# Enable "Less secure app access" (Gmail)
# Or create an "App Password" (Gmail 2FA)
# Check SMTP_USER and SMTP_PASS
```

## API Client Examples

### Using cURL

```bash
# Signup
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"firstName":"John","lastName":"Doe","email":"john@example.com","username":"johndoe","password":"password123","confirmPassword":"password123"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}'

# Get current user (with token)
curl -X GET http://localhost:5000/api/users/current \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Using Fetch

```javascript
// Signup
const response = await fetch('http://localhost:5000/api/auth/signup', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
    username: 'johndoe',
    password: 'password123',
    confirmPassword: 'password123'
  })
});

const data = await response.json();
const { accessToken } = data.data;

// Use token for subsequent requests
const profile = await fetch('http://localhost:5000/api/users/current', {
  headers: { 'Authorization': `Bearer ${accessToken}` }
});
```

## Video Processing with FFmpeg

For production video handling, integrate FFmpeg:

```bash
# Install FFmpeg
npm install fluent-ffmpeg

# Generate thumbnail
ffmpeg -i input.mp4 -ss 00:00:01 -s 320x240 -f image2 thumb.png
```

See `src/utils/ffmpegHelper.js` (future) for implementation.

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## License

This project is licensed under the ISC License.

## Support

For issues and feature requests, please create an issue on GitHub.

## Author

Developed by Chirag
