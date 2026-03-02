# LoupeNet Backend - Setup Guide

## Quick Start

### 1. Prerequisites
- Node.js 18+
- MongoDB 6.0+
- Git

### 2. Clone Repository
```bash
git clone <repository-url>
cd LoupeNet_Backend
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Setup Environment
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/loupenet
JWT_ACCESS_SECRET=your-secret-key-here
JWT_REFRESH_SECRET=your-refresh-secret-key
```

### 5. Start MongoDB
```bash
# macOS with Homebrew
brew services start mongodb-community

# Docker
docker run -d -p 27017:27017 -e MONGO_INITDB_ROOT_USERNAME=root -e MONGO_INITDB_ROOT_PASSWORD=password mongo:6.0

# Or use MongoDB Atlas (cloud)
# Update MONGODB_URI in .env with connection string
```

### 6. Run Development Server
```bash
npm run dev
```

Visit `http://localhost:5000/health` to verify the server is running.

---

## Docker Setup

### Option A: Using Docker Compose (Recommended)

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop services
docker-compose down
```

### Option B: Manual Docker

```bash
# Build image
docker build -t loupenet-backend .

# Run container
docker run -p 5000:5000 \
  -e MONGODB_URI=mongodb://host.docker.internal:27017/loupenet \
  loupenet-backend
```

---

## Configuration Guide

### JWT Secrets (Critical!)

Generate strong secrets:
```bash
# On macOS/Linux
openssl rand -hex 32

# On Windows
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Update `.env`:
```
JWT_ACCESS_SECRET=<paste-generated-secret>
JWT_REFRESH_SECRET=<paste-generated-secret>
JWT_EMAIL_VERIFY_SECRET=<paste-generated-secret>
JWT_RESET_PASSWORD_SECRET=<paste-generated-secret>
```

### Email Configuration

#### Using Gmail:
1. Enable 2-Factor Authentication
2. Create App Password: https://myaccount.google.com/apppasswords
3. Add to `.env`:
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=<app-password>
SMTP_FROM_EMAIL=noreply@loupenet.com
```

#### Using Other SMTP Providers:
- SendGrid: https://sendgrid.com
- Mailgun: https://mailgun.com
- AWS SES: https://aws.amazon.com/ses/

### AWS S3 Setup

1. Create S3 bucket:
   - Go to https://console.aws.amazon.com/s3
   - Create bucket (e.g., `loupenet-media`)
   - Enable public access

2. Create IAM user with S3 permissions:
   - Go to IAM console
   - Create user with S3 full access
   - Generate access keys

3. Configure S3 CORS:
   ```json
   [
     {
       "AllowedHeaders": ["*"],
       "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
       "AllowedOrigins": ["*"],
       "ExposeHeaders": ["ETag"]
     }
   ]
   ```

4. Add to `.env`:
```
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=<your-access-key>
AWS_SECRET_ACCESS_KEY=<your-secret-key>
AWS_S3_BUCKET=loupenet-media
```

---

## Testing

### Run Tests
```bash
npm test
npm run test:watch
npm run test:coverage
```

### Manual API Testing

#### Using Postman:
1. Import `POSTMAN_COLLECTION.json` into Postman
2. Set variables in Postman environment:
   - `baseUrl`: http://localhost:5000
   - `accessToken`: (obtained from login)
   - `refreshToken`: (obtained from login)

#### Using cURL:

```bash
# Signup
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "username": "johndoe",
    "password": "password123",
    "confirmPassword": "password123"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'

# Get current user
curl -X GET http://localhost:5000/api/users/current \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Database Seeding

Create initial test data:

```javascript
// Run in MongoDB console
use loupenet;

db.users.insertOne({
  firstName: "Test",
  lastName: "User",
  email: "test@example.com",
  username: "testuser",
  password: "hashed_password",
  isVerified: true,
  createdAt: new Date()
});
```

---

## Troubleshooting

### MongoDB Connection Failed
```bash
# Check if MongoDB is running
mongosh

# Or check port
lsof -i :27017

# Update MONGODB_URI in .env if needed
MONGODB_URI=mongodb://localhost:27017/loupenet
```

### CORS Errors
```bash
# Add frontend URL to .env
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8000,https://yourdomain.com
```

### S3 Upload Fails
```bash
# Verify AWS credentials
aws configure

# Check bucket exists
aws s3 ls

# Check bucket permissions
aws s3api get-bucket-acl --bucket loupenet-media
```

### Email Not Sending
```bash
# Test SMTP connection
npm install smtp-tester

# Check Gmail App Password works
# Enable "Less secure apps" or use App Password
```

### Port Already in Use
```bash
# Find process using port 5000
lsof -i :5000

# Kill process
kill -9 <PID>

# Or use different port
PORT=5001 npm run dev
```

---

## Production Deployment

### Using Docker Compose
```bash
# Build production image
docker-compose build

# Deploy
docker-compose -f docker-compose.yml up -d

# Monitor
docker-compose logs -f backend
```

### Using AWS EC2
```bash
# SSH into instance
ssh -i key.pem ubuntu@your-instance-ip

# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Clone repo and deploy
git clone <repo-url>
cd LoupeNet_Backend
docker-compose up -d
```

### Using Heroku
```bash
# Install Heroku CLI
npm install -g heroku

# Login and create app
heroku login
heroku create loupenet-api

# Set environment variables
heroku config:set NODE_ENV=production JWT_ACCESS_SECRET=<secret> ...

# Deploy
git push heroku main
```

### Using Railway/Render
1. Connect GitHub repository
2. Add environment variables
3. Deploy automatically on push

---

## Monitoring & Logging

### View Logs
```bash
# Docker logs
docker-compose logs -f backend

# Application logs
tail -f logs/app.log
```

### Health Check
```bash
curl http://localhost:5000/health
```

### Performance Monitoring
- Use MongoDB Atlas monitoring (cloud)
- Enable Express middleware logging
- Monitor S3 uploads/downloads

---

## Scaling Tips

### Database Optimization
1. Add MongoDB indexes
2. Use connection pooling
3. Enable compression

### Caching Layer
```javascript
// Add Redis for session storage
npm install redis
```

### CDN for Media
1. Configure CloudFront (AWS)
2. Or use Cloudinary

### Horizontal Scaling
1. Use load balancer (nginx)
2. Run multiple Node instances
3. Use clustering (PM2)

---

## Security Checklist

- [ ] Change all JWT secrets
- [ ] Set secure CORS origins
- [ ] Enable HTTPS/SSL
- [ ] Use environment variables
- [ ] Enable MongoDB authentication
- [ ] Restrict S3 bucket access
- [ ] Rate limiting configured
- [ ] CSRF protection enabled
- [ ] Input validation enabled
- [ ] Error messages don't leak info
- [ ] Dependency vulnerabilities checked (`npm audit`)
- [ ] Regular backups configured
- [ ] Monitoring/alerting setup

---

## Performance Tips

1. **Database Queries**: Use indexes, select only needed fields
2. **Pagination**: Use cursor-based for large datasets
3. **Caching**: Cache frequently accessed data
4. **Compression**: Enable gzip compression
5. **CDN**: Serve media through CDN
6. **Monitoring**: Track API response times

---

## Getting Help

### Documentation
- API Docs: See README.md
- Postman Collection: POSTMAN_COLLECTION.json
- Models: src/models/

### Resources
- Express: https://expressjs.com
- MongoDB: https://mongodb.com
- Socket.IO: https://socket.io
- AWS S3: https://aws.amazon.com/s3

### Issues
- Check GitHub issues
- Review error logs
- Check environment variables

---

## Next Steps

1. ✅ Setup complete
2. 📝 Test API endpoints with Postman
3. 🔌 Integrate with frontend
4. 🚀 Deploy to production
5. 📊 Monitor and optimize
