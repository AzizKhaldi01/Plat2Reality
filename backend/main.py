import sys, os
from dotenv import load_dotenv

# Load environment variables first
load_dotenv()

sys.path.append(os.path.join(os.path.dirname(__file__), 'src'))

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import uvicorn
import os
from pathlib import Path
import uuid
import shutil
from typing import Optional

# Import routers
from api.floorplan.build_3d_model import router as floorplan_router

# Import services
from src.services.image_processor import ImageProcessor
from src.services.wall_detector import WallDetector
from src.services.room_detector import RoomDetector
from src.services.feature_detector import FeatureDetector
from src.services.ai_generator import AIGenerator
from src.utils.geometry import GeometryUtils

# Environment variables loaded at startup

# Initialize FastAPI app
app = FastAPI(
    title="Plat2Reality API",
    description="Convert 2D floor plans to 3D models",
    version="1.0.0"
)

# CORS configuration: comma-separated list of allowed frontends
origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Configuration
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads"))
MODELS_DIR = Path(os.getenv("MODELS_DIR", "./models"))
MAX_FILE_SIZE = int(os.getenv("MAX_FILE_SIZE", 10485760))  # 10MB

# Create directories
UPLOAD_DIR.mkdir(exist_ok=True)
MODELS_DIR.mkdir(exist_ok=True)

# Mount static files for models
app.mount("/models", StaticFiles(directory=str(MODELS_DIR)), name="models")

# Include routers
app.include_router(floorplan_router, prefix="/api/floorplan", tags=["floorplan"])

# Pydantic models
class ProcessRequest(BaseModel):
    file_id: str
    settings: Optional[dict] = {
        "wall_height": 9,
        "wall_thickness": 0.5,
        "scale_factor": 1.0
    }
    prompt: Optional[str] = ""

class ExportRequest(BaseModel):
    model_data: dict
    format: str = "glb"

# Health check
@app.get("/")
async def root():
    return {
        "message": "Plat2Reality API",
        "version": "1.0.0",
        "status": "running"
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

# Upload endpoint
@app.post("/api/upload")
async def upload_floorplan(file: UploadFile = File(...)):
    """
    Upload a floor plan image
    """
    try:
        # Validate file type
        allowed_types = ["image/jpeg", "image/png", "image/jpg", "application/pdf"]
        if file.content_type not in allowed_types:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid file type. Allowed types: {', '.join(allowed_types)}"
            )
        
        # Read file content
        content = await file.read()
        
        # Validate file size
        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"File too large. Maximum size: {MAX_FILE_SIZE / 1024 / 1024}MB"
            )
        
        # Generate unique file ID
        file_id = str(uuid.uuid4())
        file_extension = Path(file.filename).suffix
        file_path = UPLOAD_DIR / f"{file_id}{file_extension}"
        
        # Save file
        with open(file_path, "wb") as f:
            f.write(content)
        
        return JSONResponse({
            "file_id": file_id,
            "filename": file.filename,
            "size": len(content),
            "message": "File uploaded successfully"
        })
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

# Process endpoint
@app.post("/api/process")
async def process_floorplan(request: ProcessRequest):
    """
    Process uploaded floor plan and generate 3D model data
    """
    try:
        # Find uploaded file
        file_path = None
        for ext in [".jpg", ".jpeg", ".png", ".pdf"]:
            potential_path = UPLOAD_DIR / f"{request.file_id}{ext}"
            if potential_path.exists():
                file_path = potential_path
                break
        
        if not file_path:
            raise HTTPException(status_code=404, detail="File not found")
        
        # Initialize processors
        image_processor = ImageProcessor()
        wall_detector = WallDetector()
        room_detector = RoomDetector()
        feature_detector = FeatureDetector()
        ai_generator = AIGenerator()
        
        # Step 1: Load and preprocess image
        print(f"Processing file: {file_path}")
        image = image_processor.load_image(str(file_path))
        processed_image = image_processor.preprocess(image)
        
        # Step 2: Detect walls
        print("Detecting walls...")
        walls = wall_detector.detect_walls(
            processed_image,
            thickness=request.settings.get("wall_thickness", 0.5)
        )
        
        # Step 3: Detect rooms
        print("Detecting rooms...")
        rooms = room_detector.detect_rooms(processed_image, walls)
        
        # Step 4: Detect doors and windows
        print("Detecting features...")
        doors = feature_detector.detect_doors(processed_image, walls)
        windows = feature_detector.detect_windows(processed_image, walls)
        
        # Step 5: Calculate metadata
        total_area = sum(room.get("area", 0) for room in rooms)
        
        # Step 6: Apply settings
        wall_height = request.settings.get("wall_height", 9)
        for wall in walls:
            wall["height"] = wall_height
        
        # Prepare response
        response_data = {
            "metadata": {
                "scale": "1:100",
                "units": "feet",
                "totalArea": total_area,
                "processingTime": "2.3s"
            },
            "walls": walls,
            "rooms": rooms,
            "doors": doors,
            "windows": windows,
            "settings": request.settings
        }

        # Step 7: AI Enhancement (if prompt provided)
        if request.prompt:
            print(f"Enhancing with AI prompt: {request.prompt}")
            response_data = ai_generator.enhance_model(response_data, str(file_path), request.prompt)
        
        # Save processed model
        model_path = MODELS_DIR / f"{request.file_id}.json"
        import json
        with open(model_path, "w") as f:
            json.dump(response_data, f, indent=2)
        
        print(f"Processing complete: {len(walls)} walls, {len(rooms)} rooms, {len(doors)} doors, {len(windows)} windows")
        
        return JSONResponse(response_data)
    
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")

# Export endpoint
@app.post("/api/export")
async def export_model(request: ExportRequest):
    """
    Export 3D model in specified format
    """
    try:
        # For MVP, we'll return a simple response
        # In production, this would generate actual GLB/OBJ files
        return JSONResponse({
            "message": "Export functionality coming soon",
            "format": request.format,
            "status": "pending"
        })
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")

# Get example floor plans
@app.get("/api/examples")
async def get_examples():
    """
    Get list of example floor plans
    """
    return JSONResponse({
        "examples": [
            {
                "id": "example-1",
                "name": "Simple 1-Bedroom Apartment",
                "thumbnail": "/examples/1bedroom.png"
            },
            {
                "id": "example-2",
                "name": "2-Bedroom Apartment",
                "thumbnail": "/examples/2bedroom.png"
            },
            {
                "id": "example-3",
                "name": "Office Space",
                "thumbnail": "/examples/office.png"
            }
        ]
    })

# Run server
if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        reload=True,
        log_level="info"
    )
