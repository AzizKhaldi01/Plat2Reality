# Plat2Reality - 2D Floor Plan to 3D Apartment Generator

Transform 2D floor plan images into interactive 3D models in your browser using AI.

## 🚀 Features

- **🤖 AI-Powered Analysis**: Google Gemini AI automatically extracts walls, rooms, doors, windows, and stairs from floor plan images
- **Image Upload**: Support for JPEG, PNG, and PDF floor plans
- **Smart Detection**: Precise coordinate extraction with automatic scale estimation
- **3D Rendering**: Interactive Three.js-powered 3D visualization
- **Real-time Controls**: Adjust wall height, thickness, and materials
- **Data Visualization**: View extracted floor plan data in a beautiful, organized interface
- **Custom Prompts**: Guide AI analysis with custom instructions
- **Export Options**: Export as GLB, OBJ, or screenshot
- **Responsive UI**: Modern, intuitive interface built with Next.js and Tailwind CSS

## 🏗️ Architecture

### Frontend
- **Framework**: Next.js 14 (App Router)
- **3D Engine**: Three.js + React Three Fiber
- **AI Integration**: Google Gemini 1.5 Flash
- **UI**: Tailwind CSS + shadcn/ui
- **State**: Zustand
- **Language**: TypeScript

### Backend (Optional)
- **Framework**: FastAPI (Python)
- **Computer Vision**: OpenCV + scikit-image
- **Image Processing**: PIL, NumPy
- **API**: RESTful endpoints

> **Note**: The AI analysis now runs on the frontend via Gemini API, making the backend optional for basic floor plan processing.

## 📋 Prerequisites

- Node.js 20+ and npm
- **Google Gemini API Key** ([Get one here](https://makersuite.google.com/app/apikey))
- Python 3.9+ (optional, for backend features)

## 🛠️ Installation

### 1. Clone the repository
```bash
git clone <repository-url>
cd Plat2Reality
```

### 2. Frontend Setup (Required)

```bash
cd frontend

# Install dependencies
npm install

# Copy environment file
copy .env.example .env  # Windows
# cp .env.example .env  # macOS/Linux

# Add your Gemini API key to .env
# GOOGLE_API_KEY=your_actual_api_key_here
```

### 3. Backend Setup (Optional)

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

## 🚀 Running the Application

### Frontend Only (AI Analysis)

```bash
cd frontend
npm run dev
```

Frontend will run on `http://localhost:3000`

### With Backend (Full Features)

**Terminal 1 - Backend:**
```bash
cd backend
venv\Scripts\activate  # Windows
python main.py
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

## 📖 Usage

1. **Upload Floor Plan**: Drag and drop or click to upload a floor plan image
2. **Optional Prompt**: Add custom instructions to guide the AI analysis
3. **Generate**: Click "Generate 3D Model" to analyze with AI
4. **View Data**: See extracted walls, rooms, doors, and windows
5. **Explore 3D**: Use mouse to rotate, zoom, and pan the 3D model
6. **Customize**: Adjust settings in the left panel
7. **Export**: Download your 3D model in GLB format or as a screenshot

## 🎮 Controls

- **Left Mouse**: Rotate camera
- **Right Mouse**: Pan camera
- **Scroll Wheel**: Zoom in/out
- **Reset Button**: Return to default view
- **Top View**: Switch to top-down perspective
- **Isometric**: Switch to isometric view
- **Walk Mode**: First-person exploration (WASD + mouse)

## 🔧 Configuration

### Frontend (.env)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
GOOGLE_API_KEY=your_gemini_api_key_here
```

### Backend (.env) - Optional
```env
PORT=8000
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760  # 10MB
CORS_ORIGINS=http://localhost:3000
```

## 📁 Project Structure

```
Plat2Reality/
├── frontend/                    # Next.js frontend
│   ├── app/
│   │   ├── api/
│   │   │   └── analyze/        # AI analysis API route
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── FloorPlanUploader.tsx
│   │   ├── FloorPlanDataViewer.tsx  # NEW: Data visualization
│   │   ├── Scene3D.tsx
│   │   └── ControlPanel.tsx
│   ├── lib/
│   │   ├── store.ts
│   │   └── three-builder.ts
│   └── public/
├── backend/                     # FastAPI backend (optional)
│   ├── src/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   └── uploads/
├── AI_FLOOR_PLAN_ANALYSIS.md   # Detailed AI documentation
└── README.md
```

## 🤖 AI Floor Plan Analysis

The app uses **Google Gemini 1.5 Flash** to analyze floor plans and extract:

- **Metadata**: Image dimensions, scale information
- **Walls**: Start/end coordinates, thickness, type
- **Doors**: Position, width, angle, type
- **Windows**: Position, dimensions, angle
- **Stairs**: Bounding box, step count, direction
- **Rooms**: Polygon boundaries, labels, area

For detailed documentation, see [AI_FLOOR_PLAN_ANALYSIS.md](./AI_FLOOR_PLAN_ANALYSIS.md)

## 🎯 Performance

- **AI Analysis**: 2-5 seconds
- **3D Model Generation**: < 1 second
- **Render Frame Rate**: 60 FPS
- **Max File Size**: 10MB

## 🔮 Future Enhancements

- ✅ AI-powered floor plan analysis
- [ ] AI furniture detection from floor plans
- [ ] Multi-floor building support
- [ ] VR/AR walkthrough mode
- [ ] Cost estimation tools
- [ ] Material library expansion
- [ ] Batch processing multiple floor plans

## 🐛 Troubleshooting

### "GOOGLE_API_KEY is not set"
- Add your API key to `.env` file in the frontend directory
- Restart the development server

### "Processing failed"
- Check your internet connection
- Verify your Gemini API key is valid
- Try a clearer floor plan image
- Add a more specific prompt

### Frontend won't start
- Ensure Node.js 20+ is installed
- Delete `node_modules` and reinstall: `npm install`
- Check `.env` configuration

### 3D model not rendering
- Check browser console for errors
- Ensure the AI analysis completed successfully
- Try a different sample floor plan

## 📝 API Documentation

### Frontend API Route
```
POST /api/analyze
Content-Type: multipart/form-data

Body:
- file: Floor plan image
- prompt: (Optional) Custom instructions
```

### Backend API (if running)
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## 📄 License

MIT License - see [LICENSE](./LICENSE) for details

## 🤝 Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

## 📧 Support

For issues and questions, please open a GitHub issue.

---

Built with ❤️ using Next.js, Three.js, Google Gemini AI, and FastAPI