# Plat2Reality - Quick Start Guide

## 🚀 Getting Started

This guide will help you get the Plat2Reality application running on your local machine in under 10 minutes.

## Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js 20+** and npm
- **Python 3.9+**
- **pip** (Python package manager)

## Step 1: Backend Setup

### 1.1 Navigate to backend directory
```powershell
cd backend
```

### 1.2 Create and activate Python virtual environment
```powershell
# Create virtual environment
python -m venv venv

# Activate it (Windows PowerShell)
.\venv\Scripts\Activate.ps1

# If you get an execution policy error, run:
# Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### 1.3 Install Python dependencies
```powershell
pip install -r requirements.txt
```

### 1.4 Create environment file (optional)
The backend will use default values if no .env file exists. Default configuration:
- PORT=8000
- UPLOAD_DIR=./uploads
- MAX_FILE_SIZE=10MB
- CORS_ORIGINS=http://localhost:3000

### 1.5 Start the backend server
```powershell
python main.py
```

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete.
```

**Keep this terminal window open!**

## Step 2: Frontend Setup

### 2.1 Open a NEW terminal and navigate to frontend directory
```powershell
cd frontend
```

### 2.2 Install Node dependencies
```powershell
npm install
```

This will install all required packages including:
- Next.js
- React Three Fiber
- Three.js
- Tailwind CSS
- Zustand
- and more...

### 2.3 Start the development server
```powershell
npm run dev
```

You should see:
```
- ready started server on 0.0.0.0:3000, url: http://localhost:3000
- event compiled client and server successfully
```

## Step 3: Access the Application

1. Open your web browser
2. Navigate to: **http://localhost:3000**
3. You should see the Plat2Reality interface!

## 🎯 How to Use

### Upload a Floor Plan
1. **Drag and drop** a floor plan image (JPEG, PNG, or PDF) into the upload zone
   - OR click the upload zone to browse for a file
2. Wait for the upload to complete (you'll see a success message)

### Generate 3D Model
1. Click the **"Generate 3D Model"** button
2. Wait 2-5 seconds for processing
3. The 3D model will appear in the viewport!

### Explore the 3D Model
- **Left Click + Drag**: Rotate the camera
- **Right Click + Drag**: Pan the view
- **Scroll Wheel**: Zoom in/out
- Use the **View Controls** buttons:
  - 🔄 Reset Camera
  - ⬇️ Top View
  - 📐 Isometric View

### Adjust Settings
In the left panel, you can:
- Adjust wall height (8-12 feet)
- Change wall thickness (4-12 inches)
- Toggle ceiling visibility
- Toggle measurements display
- Change material presets

### Export (Coming Soon)
- Export as GLB
- Export as OBJ
- Take screenshots

## 📁 Test with Sample Floor Plans

Sample floor plans are available in `frontend/public/examples/`:
- `simple_1bedroom_floorplan.png` - Simple 1-bedroom apartment
- `2bedroom_floorplan.png` - 2-bedroom apartment
- `office_floorplan.png` - Small office space

## 🐛 Troubleshooting

### Backend won't start
**Error: "No module named 'fastapi'"**
- Solution: Make sure you activated the virtual environment and ran `pip install -r requirements.txt`

**Error: "Address already in use"**
- Solution: Port 8000 is already in use. Kill the process or change the PORT in .env

### Frontend won't start
**Error: "Cannot find module"**
- Solution: Delete `node_modules` folder and `package-lock.json`, then run `npm install` again

**Error: "Port 3000 is already in use"**
- Solution: Kill the process using port 3000 or run `npm run dev -- -p 3001` to use a different port

### 3D Model not appearing
1. Check browser console for errors (F12)
2. Ensure backend is running on http://localhost:8000
3. Try uploading a different floor plan image
4. Check that the image has clear, dark lines on a light background

### TypeScript Errors in IDE
- These are often false positives during development
- The application should still run correctly
- Try restarting the TypeScript server in your IDE

## 🔧 Development Tips

### Hot Reload
Both frontend and backend support hot reload:
- Frontend: Changes to React components will auto-refresh
- Backend: Changes to Python files will auto-restart the server

### API Documentation
Once the backend is running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### Performance Monitoring
The 3D viewport includes a performance stats panel (FPS counter) in the top-left corner.

## 📊 Expected Performance

- **Image Upload**: < 1 second
- **Image Processing**: 2-5 seconds (depending on image size and complexity)
- **3D Rendering**: 60 FPS for models with < 50 walls
- **File Size Limit**: 10MB

## 🎨 Architecture Overview

```
┌─────────────────────────────────────────┐
│  Frontend (Next.js + Three.js)          │
│  Port: 3000                             │
│  - React Components                     │
│  - 3D Visualization                     │
│  - User Interface                       │
└─────────────┬───────────────────────────┘
              │ HTTP REST API
              │
┌─────────────▼───────────────────────────┐
│  Backend (FastAPI + OpenCV)             │
│  Port: 8000                             │
│  - Image Processing                     │
│  - Computer Vision                      │
│  - Feature Detection                    │
└─────────────────────────────────────────┘
```

## 📝 Next Steps

Now that you have the application running:
1. Try uploading different floor plan images
2. Experiment with the settings
3. Explore the 3D models from different angles
4. Check out the code to understand how it works

## 🆘 Need Help?

- Check the main README.md for detailed documentation
- Review ARCHITECTURE.md for technical details
- Open an issue on GitHub
- Check the browser console and terminal for error messages

---

**Happy Building! 🏗️**
