# Production Deployment Guide

## Pre-Deployment Checklist

### Security
- [ ] All JWT secrets are strong (use `openssl rand -hex 32`)
- [ ] Database password is strong
- [ ] AWS IAM users have minimal permissions
- [ ] CORS origins are restricted to frontend domain
- [ ] HTTPS/SSL is configured
- [ ] Environment variables are set via secrets manager
- [ ] Database backups are scheduled
- [ ] Error logging doesn't expose sensitive data
- [ ] API rate limiting is configured
- [ ] Input validation is enabled

### Performance
- [ ] MongoDB indexes are created
- [ ] Gzip compression is enabled
- [ ] S3 CloudFront CDN is configured
- [ ] Database connection pooling is enabled
- [ ] Node.js cluster mode is enabled (optional)
- [ ] PM2 or similar process manager is configured

### Monitoring
- [ ] Error tracking (Sentry/Rollbar) is setup
- [ ] Performance monitoring (New Relic/DataDog) is setup
- [ ] Log aggregation (ELK/Splunk) is configured
- [ ] Uptime monitoring is configured
- [ ] Alerts are configured for critical issues

---

## Deployment Options

### Option 1: AWS EC2 + RDS + S3

#### Step 1: Launch EC2 Instance
```bash
# Instance specs recommended:
# - t3.medium (2 vCPU, 4GB RAM)
# - Ubuntu 22.04 LTS
# - 50GB EBS volume
# - Security group: Allow 80, 443, 22
```

#### Step 2: Setup Instance
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -sL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Install Nginx
sudo apt install -y nginx

# Install Certbot (SSL)
sudo apt install -y certbot python3-certbot-nginx
```

#### Step 3: Deploy Application
```bash
# Clone repository
cd /home/ubuntu
git clone <your-repo-url>
cd LoupeNet_Backend

# Create .env file
nano .env

# Add all production variables
NODE_ENV=production
MONGODB_URI=mongodb://user:pass@rds-endpoint:27017/loupenet
# ... other variables
```

#### Step 4: Setup MongoDB (RDS)
```bash
# Go to AWS RDS console
# Create MongoDB instance
# - Engine: MongoDB
# - Version: 6.0
# - Instance class: db.t3.medium
# - Storage: 100GB
# - Backup: 7 days
# - Multi-AZ: Yes (for production)

# Get connection string and add to .env
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/loupenet?retryWrites=true&w=majority
```

#### Step 5: Configure Nginx Reverse Proxy
```bash
sudo nano /etc/nginx/sites-available/loupenet

# Add:
upstream loupenet {
  server localhost:5000;
}

server {
  listen 80;
  server_name your-domain.com;

  client_max_body_size 100M;

  location / {
    proxy_pass http://loupenet;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}

# Enable site
sudo ln -s /etc/nginx/sites-available/loupenet /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### Step 6: Setup SSL with Let's Encrypt
```bash
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
```

#### Step 7: Deploy with Docker
```bash
cd /home/ubuntu/LoupeNet_Backend

# Update docker-compose.yml for production
# Remove mongo service (use RDS instead)

# Start application
docker-compose up -d

# View logs
docker-compose logs -f backend

# Setup auto-restart
sudo systemctl enable docker
```

#### Step 8: Configure Monitoring
```bash
# Install CloudWatch agent (AWS)
wget https://s3.amazonaws.com/amazoncloudwatch-agent/ubuntu/amd64/latest/amazon-cloudwatch-agent.deb
sudo dpkg -i amazon-cloudwatch-agent.deb

# Or use Datadog
sudo DD_AGENT_MAJOR_VERSION=7 DD_API_KEY=<key> DD_SITE="datadoghq.com" bash -c "$(curl -L https://s3.amazonaws.com/dd-agent/scripts/install_agent.sh)"
```

---

### Option 2: Heroku Deployment

#### Step 1: Setup Heroku CLI
```bash
# Install Heroku CLI
curl https://cli-assets.heroku.com/install.sh | sh

# Login
heroku login

# Create app
heroku create loupenet-api

# Add buildpacks
heroku buildpacks:add heroku/nodejs
heroku buildpacks:add heroku/python  # For FFmpeg support
```

#### Step 2: Configure Environment
```bash
heroku config:set NODE_ENV=production
heroku config:set JWT_ACCESS_SECRET=$(openssl rand -hex 32)
heroku config:set JWT_REFRESH_SECRET=$(openssl rand -hex 32)
# ... add other variables

# View config
heroku config
```

#### Step 3: Add MongoDB Atlas
```bash
# Go to https://www.mongodb.com/cloud/atlas
# Create free cluster
# Get connection string

heroku config:set MONGODB_URI="mongodb+srv://user:pass@cluster.mongodb.net/loupenet"
```

#### Step 4: Deploy
```bash
# Add Heroku remote
heroku git:remote -a loupenet-api

# Deploy
git push heroku main

# View logs
heroku logs --tail

# Scale dynos
heroku ps:scale web=2
```

#### Step 5: Configure Add-ons
```bash
# PostgreSQL (if needed)
heroku addons:create heroku-postgresql:hobby-dev

# Papertrail (logging)
heroku addons:create papertrail:choosen

# Sentry (error tracking)
heroku addons:create sentry:f1
```

---

### Option 3: Docker Swarm

#### Step 1: Setup Swarm
```bash
# Initialize swarm manager
docker swarm init

# Join worker nodes
docker swarm join --token <token> <manager-ip>:2377
```

#### Step 2: Create Services
```bash
# Create network
docker network create -d overlay loupenet

# Deploy stack
docker stack deploy -c docker-compose.yml loupenet

# Monitor
docker stack services loupenet
docker service logs loupenet_backend
```

---

### Option 4: Kubernetes

#### Step 1: Create Deployment
```yaml
# deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: loupenet-backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: loupenet-backend
  template:
    metadata:
      labels:
        app: loupenet-backend
    spec:
      containers:
      - name: backend
        image: your-registry/loupenet-backend:latest
        ports:
        - containerPort: 5000
        env:
        - name: NODE_ENV
          value: "production"
        - name: MONGODB_URI
          valueFrom:
            secretKeyRef:
              name: mongodb-uri
              key: uri
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
---
apiVersion: v1
kind: Service
metadata:
  name: loupenet-backend
spec:
  selector:
    app: loupenet-backend
  ports:
  - protocol: TCP
    port: 80
    targetPort: 5000
  type: LoadBalancer
```

#### Step 2: Deploy
```bash
# Create secret
kubectl create secret generic mongodb-uri --from-literal=uri="mongodb+srv://..."

# Deploy
kubectl apply -f deployment.yaml

# Check status
kubectl get deployments
kubectl get services
```

---

## Performance Optimization

### Database Optimization
```javascript
// Add connection pooling
const options = {
  maxPoolSize: 10,
  minPoolSize: 5,
  serverSelectionTimeoutMS: 5000,
};

mongoose.connect(uri, options);

// Create indexes
User.collection.createIndex({ email: 1 });
Post.collection.createIndex({ author: 1, createdAt: -1 });
Notification.collection.createIndex({ recipient: 1, createdAt: -1 });
```

### Caching with Redis
```javascript
// Install: npm install redis ioredis

import redis from 'redis';

const client = redis.createClient({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
});

// Cache user profile
const getCachedUser = async (userId) => {
  const cached = await client.get(`user:${userId}`);
  if (cached) return JSON.parse(cached);
  
  const user = await User.findById(userId);
  await client.setex(`user:${userId}`, 3600, JSON.stringify(user));
  return user;
};
```

### Compression
```javascript
import compression from 'compression';

app.use(compression({
  level: 6,
  threshold: 1024, // Only compress > 1KB
}));
```

### CDN for Media
```javascript
// Use CloudFront or Cloudinary
const getOptimizedImageUrl = (url) => {
  return `https://cdn.yourdomin.com/image?url=${encodeURIComponent(url)}&w=800&q=80`;
};
```

---

## Monitoring & Alerting

### Error Tracking (Sentry)
```bash
npm install @sentry/node @sentry/tracing
```

```javascript
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});

app.use(Sentry.Handlers.requestHandler());
app.use(Sentry.Handlers.errorHandler());
```

### Performance Monitoring (New Relic)
```bash
npm install newrelic

# Add to top of index.js
require('newrelic');
```

### Log Aggregation (Winston)
```javascript
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple(),
    }),
  ],
});
```

---

## Backup & Disaster Recovery

### MongoDB Backups
```bash
# Automated daily backups with MongoDB Atlas
# Or manual backup:
mongodump --uri="mongodb+srv://..." --out=/backups/daily

# Restore
mongorestore --uri="mongodb+srv://..." /backups/daily
```

### S3 Backups
```bash
# Enable versioning on S3 bucket
aws s3api put-bucket-versioning --bucket loupenet-media --versioning-configuration Status=Enabled

# Lifecycle policy (delete old versions after 30 days)
aws s3api put-bucket-lifecycle-configuration --bucket loupenet-media --lifecycle-configuration file://lifecycle.json
```

---

## Scaling Strategy

### Vertical Scaling
1. Increase instance size (t3.medium → t3.large)
2. Increase database resources
3. Increase cache server resources

### Horizontal Scaling
1. Load balancer (nginx, AWS ALB)
2. Multiple Node.js instances
3. Database replication
4. Redis cluster

### Auto-scaling
```bash
# AWS Auto Scaling Group
# Scale based on:
# - CPU > 70%
# - Memory > 80%
# - Network traffic
```

---

## Cost Optimization

### AWS Cost Estimates (Monthly)
- EC2 t3.medium: $30
- RDS MongoDB db.t3.medium: $50
- S3 Storage (1TB): $23
- Data Transfer: $0 (within region)
- **Total: ~$100/month**

### Reduce Costs
1. Use spot instances (70% discount)
2. Reserved instances (40% discount)
3. S3 Intelligent-Tiering
4. CloudFront (reduce bandwidth)
5. Schedule non-critical backups

---

## Troubleshooting Production Issues

### High Memory Usage
```bash
# Check process
ps aux | grep node

# Restart container
docker-compose restart backend

# Check for memory leaks
npm install clinic
clinic doctor -- node src/index.js
```

### Database Connection Issues
```bash
# Test connection
mongosh "mongodb+srv://..."

# Check connection pool
db.currentOp()

# Kill stuck connections
db.killOp(opid)
```

### S3 Upload Failures
```bash
# Check IAM permissions
aws iam get-user-policy --user-name loupenet --policy-name S3Access

# Verify bucket CORS
aws s3api get-bucket-cors --bucket loupenet-media

# Check bucket policy
aws s3api get-bucket-policy --bucket loupenet-media
```

---

## Summary

| Platform | Cost | Setup Time | Maintenance |
|----------|------|-----------|-------------|
| AWS EC2 | $100-200/mo | 2-3 hrs | Medium |
| Heroku | $50-500/mo | 30 mins | Low |
| Docker Swarm | $100-300/mo | 1 hr | Medium |
| Kubernetes | $100-500/mo | 2-3 hrs | High |

**Recommendation for MVP**: Heroku or AWS EC2
**Recommendation for Scale**: Kubernetes or Docker Swarm
