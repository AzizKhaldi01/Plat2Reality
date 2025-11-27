# Deployment Guide - Plat2Reality

## 🚀 Deployment Options

This guide covers multiple deployment strategies for the Plat2Reality application.

## Option 1: Docker Deployment (Recommended)

### Prerequisites
- Docker Desktop installed
- Docker Compose installed

### Step 1: Create Dockerfile for Backend

Create `backend/Dockerfile`:
```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for OpenCV
RUN apt-get update && apt-get install -y \
    libgl1-mesa-glx \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Create directories for uploads and models
RUN mkdir -p uploads models

# Expose port
EXPOSE 8000

# Run the application
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Step 2: Create Dockerfile for Frontend

Create `frontend/Dockerfile`:
```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy application code
COPY . .

# Build the application
RUN npm run build

# Production image
FROM node:20-alpine

WORKDIR /app

# Copy built application
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/public ./public

# Expose port
EXPOSE 3000

# Run the application
CMD ["npm", "start"]
```

### Step 3: Create docker-compose.yml

Create `docker-compose.yml` in project root:
```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - PORT=8000
      - UPLOAD_DIR=/app/uploads
      - MODELS_DIR=/app/models
      - MAX_FILE_SIZE=10485760
      - CORS_ORIGINS=http://localhost:3000,http://frontend:3000
    volumes:
      - backend-uploads:/app/uploads
      - backend-models:/app/models
    networks:
      - plat2reality-network

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:8000
    depends_on:
      - backend
    networks:
      - plat2reality-network

volumes:
  backend-uploads:
  backend-models:

networks:
  plat2reality-network:
    driver: bridge
```

### Step 4: Deploy with Docker Compose

```bash
# Build and start all services
docker-compose up --build

# Run in detached mode
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

Access the application at: **http://localhost:3000**

---

## Option 2: Cloud Deployment (Vercel + Railway)

### Frontend on Vercel

1. **Push code to GitHub**
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-repo-url>
git push -u origin main
```

2. **Deploy to Vercel**
   - Go to https://vercel.com
   - Click "New Project"
   - Import your GitHub repository
   - Configure:
     - Framework Preset: Next.js
     - Root Directory: `frontend`
     - Build Command: `npm run build`
     - Output Directory: `.next`
   - Add Environment Variable:
     - `NEXT_PUBLIC_API_URL`: Your backend URL (from Railway)
   - Click "Deploy"

### Backend on Railway

1. **Deploy to Railway**
   - Go to https://railway.app
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Select your repository
   - Configure:
     - Root Directory: `backend`
     - Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - Add Environment Variables:
     - `PORT`: (Railway auto-assigns)
     - `UPLOAD_DIR`: `./uploads`
     - `MODELS_DIR`: `./models`
     - `MAX_FILE_SIZE`: `10485760`
     - `CORS_ORIGINS`: Your Vercel frontend URL
   - Click "Deploy"

2. **Get Backend URL**
   - Copy the generated Railway URL
   - Update Vercel environment variable `NEXT_PUBLIC_API_URL`
   - Redeploy Vercel frontend

---

## Option 3: AWS Deployment

### Frontend on AWS Amplify

1. **Connect Repository**
   - Go to AWS Amplify Console
   - Click "New App" → "Host web app"
   - Connect your GitHub repository
   - Select branch: `main`

2. **Configure Build Settings**
```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - cd frontend
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: frontend/.next
    files:
      - '**/*'
  cache:
    paths:
      - frontend/node_modules/**/*
```

3. **Add Environment Variables**
   - `NEXT_PUBLIC_API_URL`: Your backend URL

### Backend on AWS EC2

1. **Launch EC2 Instance**
   - AMI: Ubuntu 22.04 LTS
   - Instance Type: t2.micro (or larger)
   - Security Group: Allow ports 22, 80, 8000

2. **SSH into Instance**
```bash
ssh -i your-key.pem ubuntu@your-ec2-ip
```

3. **Install Dependencies**
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Python
sudo apt install python3.11 python3.11-venv python3-pip -y

# Install system dependencies for OpenCV
sudo apt install libgl1-mesa-glx libglib2.0-0 -y

# Clone repository
git clone <your-repo-url>
cd Plat2Reality/backend

# Create virtual environment
python3.11 -m venv venv
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
```

4. **Run with systemd**

Create `/etc/systemd/system/plat2reality.service`:
```ini
[Unit]
Description=Plat2Reality Backend
After=network.target

[Service]
User=ubuntu
WorkingDirectory=/home/ubuntu/Plat2Reality/backend
Environment="PATH=/home/ubuntu/Plat2Reality/backend/venv/bin"
ExecStart=/home/ubuntu/Plat2Reality/backend/venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
# Enable and start service
sudo systemctl enable plat2reality
sudo systemctl start plat2reality
sudo systemctl status plat2reality
```

5. **Setup Nginx Reverse Proxy**
```bash
sudo apt install nginx -y
```

Create `/etc/nginx/sites-available/plat2reality`:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/plat2reality /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## Option 4: Heroku Deployment

### Backend on Heroku

1. **Create Heroku App**
```bash
heroku create plat2reality-backend
```

2. **Add Buildpacks**
```bash
heroku buildpacks:add --index 1 heroku/python
```

3. **Create Procfile** in `backend/`:
```
web: uvicorn main:app --host 0.0.0.0 --port $PORT
```

4. **Deploy**
```bash
cd backend
git init
git add .
git commit -m "Initial commit"
heroku git:remote -a plat2reality-backend
git push heroku main
```

### Frontend on Vercel
(Same as Option 2)

---

## Environment Variables Reference

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000  # Development
# NEXT_PUBLIC_API_URL=https://your-backend-url.com  # Production
```

### Backend (.env)
```env
PORT=8000
UPLOAD_DIR=./uploads
MODELS_DIR=./models
MAX_FILE_SIZE=10485760
CORS_ORIGINS=http://localhost:3000,https://your-frontend-url.com
```

---

## Performance Optimization

### Frontend
1. **Enable Image Optimization**
   - Next.js automatically optimizes images
   - Use `next/image` component

2. **Enable Caching**
   - Configure CDN caching headers
   - Use service workers for offline support

3. **Code Splitting**
   - Next.js automatically code-splits
   - Use dynamic imports for heavy components

### Backend
1. **Add Redis Caching**
```python
# Install: pip install redis
import redis
cache = redis.Redis(host='localhost', port=6379, db=0)
```

2. **Use Gunicorn for Production**
```bash
pip install gunicorn
gunicorn main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

3. **Enable Gzip Compression**
```python
from fastapi.middleware.gzip import GZipMiddleware
app.add_middleware(GZipMiddleware, minimum_size=1000)
```

---

## Monitoring & Logging

### Application Monitoring
- **Sentry**: Error tracking
- **LogRocket**: Session replay
- **Google Analytics**: User analytics

### Server Monitoring
- **Datadog**: Infrastructure monitoring
- **CloudWatch**: AWS monitoring
- **Prometheus + Grafana**: Custom metrics

---

## Security Checklist

✅ Use HTTPS in production
✅ Set secure CORS origins
✅ Implement rate limiting
✅ Validate all user inputs
✅ Sanitize file uploads
✅ Use environment variables for secrets
✅ Enable CSRF protection
✅ Implement authentication (for future)
✅ Regular security updates
✅ Use Content Security Policy headers

---

## Backup Strategy

1. **Database Backups** (if added later)
   - Daily automated backups
   - 30-day retention policy

2. **File Storage Backups**
   - Backup uploaded floor plans
   - Backup generated models

3. **Code Backups**
   - Git repository (GitHub/GitLab)
   - Tagged releases

---

## Scaling Considerations

### Horizontal Scaling
- Use load balancer (AWS ALB, Nginx)
- Deploy multiple backend instances
- Use shared file storage (S3, GCS)

### Vertical Scaling
- Increase server resources
- Optimize OpenCV operations
- Use GPU for image processing

### Database (Future)
- PostgreSQL for user data
- Redis for caching
- S3 for file storage

---

## Cost Estimation (Monthly)

### Small Scale (< 1000 users)
- **Vercel**: Free tier
- **Railway**: ~$5-10
- **Total**: ~$10/month

### Medium Scale (< 10,000 users)
- **Vercel Pro**: $20
- **Railway**: ~$20-50
- **Total**: ~$50-70/month

### Large Scale (> 10,000 users)
- **AWS/GCP**: $200-500
- **CDN**: $50-100
- **Total**: ~$300-600/month

---

## Support & Maintenance

### Regular Tasks
- Monitor error logs
- Update dependencies monthly
- Review performance metrics
- Backup data weekly
- Security patches as needed

### Emergency Procedures
1. Check application logs
2. Verify backend health endpoint
3. Check database connections
4. Review recent deployments
5. Rollback if necessary

---

**Ready to deploy! 🚀**

For questions or issues, refer to the main README.md or open a GitHub issue.
