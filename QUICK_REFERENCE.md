# LoupeNet Backend - Quick Reference

## 🚀 Quick Start Commands

```bash
# 1. Install dependencies
npm install

# 2. Setup environment
cp .env.example .env
# Edit .env file with your config

# 3. Start MongoDB
docker run -d -p 27017:27017 mongo:6.0

# 4. Run development server
npm run dev

# Visit: http://localhost:5000/health
```

## 🐳 Docker Commands

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop services
docker-compose down

# Rebuild images
docker-compose build --no-cache
```

## 📂 Key File Locations

| File | Purpose |
|------|---------|
| `src/index.js` | Server entry point |
| `src/app.js` | Express app configuration |
| `src/config/config.js` | Configuration management |
| `src/models/` | Database schemas |
| `src/controllers/` | Business logic |
| `src/routes/` | API endpoints |
| `src/middleware/` | Custom middleware |
| `src/utils/` | Helper functions |
| `.env.example` | Environment template |
| `docker-compose.yml` | Docker configuration |
| `README.md` | Full documentation |

## 🔌 Most Important Routes

```
POST   /api/auth/signup           Create account
POST   /api/auth/login            Login
GET    /api/users/current         Get current user
GET    /api/feed/following        Get feed
POST   /api/posts                 Create post
POST   /api/posts/:id/like        Like post
GET    /api/notifications         Get notifications
```

## 🔒 Authentication Header

All protected endpoints require:
```
Authorization: Bearer <accessToken>
```

## 📊 Main Models

```
User → Posts → Comments
     → Stories
     → Reels
     → Notifications
     → Followers/Following
```

## ⚙️ Configuration Keys

```env
# Essential
NODE_ENV              # development or production
PORT                  # Server port (default: 5000)
MONGODB_URI          # MongoDB connection string

# Security
JWT_ACCESS_SECRET    # Access token secret
JWT_REFRESH_SECRET   # Refresh token secret

# Email (for verification/reset)
SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS

# File Upload
AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_S3_BUCKET

# CORS
ALLOWED_ORIGINS      # Comma-separated domains
```

## 🧪 Testing API

```bash
# Using Postman
1. Import POSTMAN_COLLECTION.json
2. Set baseUrl: http://localhost:5000
3. Create account → Login → Get token
4. Use token in Authorization header

# Using cURL
curl -X GET http://localhost:5000/api/users/current \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 📈 Deployment

### Heroku
```bash
git push heroku main
```

### Docker
```bash
docker-compose -f docker-compose.yml up -d
```

### AWS EC2
```bash
ssh ubuntu@instance-ip
docker-compose up -d
```

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| MongoDB connection failed | Check MONGODB_URI in .env |
| CORS error | Add frontend URL to ALLOWED_ORIGINS |
| S3 upload fails | Check AWS credentials and bucket |
| Email not sending | Verify SMTP credentials |
| Port 5000 in use | `lsof -i :5000` then `kill -9 <PID>` |

## 📚 Documentation Files

- **README.md** - Full project documentation
- **SETUP_GUIDE.md** - Local and Docker setup
- **API_DOCUMENTATION.md** - API response examples
- **DEPLOYMENT_GUIDE.md** - Production deployment options
- **PROJECT_SUMMARY.md** - Complete feature list
- **POSTMAN_COLLECTION.json** - API endpoints for testing

## 🔑 Default Credentials

After setup, create test account:
```
Email: test@example.com
Username: testuser
Password: password123
```

## 📞 Helpful Links

- **MongoDB**: https://mongodb.com
- **Express**: https://expressjs.com
- **Node.js**: https://nodejs.org
- **Socket.IO**: https://socket.io
- **AWS S3**: https://aws.amazon.com/s3
- **Heroku**: https://heroku.com
- **Docker**: https://docker.com

## ⏱️ Performance Targets

- API Response Time: < 200ms
- Database Query Time: < 100ms
- Image Upload: < 3 seconds
- Video Upload: < 15 seconds
- Concurrent Users: 1000+

## 🎯 Next Steps

1. ✅ **Setup** → Run `npm install` and Docker
2. 📝 **Test** → Import Postman collection
3. 🔌 **Integrate** → Connect frontend
4. 🚀 **Deploy** → Use DEPLOYMENT_GUIDE.md
5. 📊 **Monitor** → Setup error tracking
6. 🔧 **Scale** → Optimize performance

## 💡 Pro Tips

- Generate strong JWT secrets: `openssl rand -hex 32`
- Test uploads with Postman file upload
- Monitor logs: `docker-compose logs -f`
- Use MongoDB Atlas for cloud database
- Enable CloudFront CDN for faster media delivery
- Set up Sentry for error tracking
- Use PM2 for process management in production

## 🆘 Getting Help

1. Check **TROUBLESHOOTING** section in guides
2. Review **API_DOCUMENTATION.md** for response formats
3. Check environment variables in `.env.example`
4. Read error messages in logs carefully
5. Verify database connection with MongoDB Shell

---

**You're all set! Happy coding! 🎉**

For detailed guides, see:
- Complete setup: `SETUP_GUIDE.md`
- All API endpoints: `API_DOCUMENTATION.md`
- Production deployment: `DEPLOYMENT_GUIDE.md`
