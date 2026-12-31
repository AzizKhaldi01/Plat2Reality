import os
import json
import uuid
import shutil
import subprocess
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from pydantic import BaseModel
import google.generativeai as genai
from PIL import Image
import io

router = APIRouter()

def configure_gemini():
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GOOGLE_API_KEY is not set")
    genai.configure(api_key=api_key)

# Configuration
MODELS_DIR = Path("models")
BLENDER_PATH = os.getenv("BLENDER_PATH", "blender") # Ensure this is in PATH or set in .env

class BuildModelResponse(BaseModel):
    status: str
    modelPath: str
    json_data: dict

def cleanup_files(directory: Path):
    """Cleanup temporary files after processing"""
    # In a real app, you might want to keep them for debugging or use a proper cleanup job
    pass

def run_blender_script(model_id: str, json_path: Path, output_path: Path):
    """Run Blender in headless mode to generate the model"""
    
    script_path = Path("blender/generate_model.py").absolute()
    
    # Ensure paths are absolute for Blender
    json_abs_path = json_path.absolute()
    output_abs_path = output_path.absolute()
    
    # Accepts a full path or a command name on PATH
    blender_executable = shutil.which(BLENDER_PATH)
    if not blender_executable:
        raise HTTPException(status_code=500, detail=f"Blender executable not found: {BLENDER_PATH}")
    
    cmd = [
        blender_executable,
        "-b",               # Background mode
        "-P", str(script_path), # Python script
        "--",               # Separator for script args
        str(json_abs_path), # Arg 1: JSON path
        str(output_abs_path)# Arg 2: Output GLB path
    ]
    
    print(f"Running Blender command: {cmd}")
    
    try:
        result = subprocess.run(
            cmd, 
            capture_output=True, 
            text=True, 
            check=True,
            timeout=120 # 2 minute timeout
        )
        print("Blender Output:", result.stdout)
    except subprocess.CalledProcessError as e:
        print(f"Blender Failed with return code {e.returncode}")
        print(f"STDOUT: {e.stdout}")
        print(f"STDERR: {e.stderr}")
        raise HTTPException(status_code=500, detail=f"Blender generation failed: {e.stderr}")
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=500, detail="Blender generation timed out")
    except FileNotFoundError:
        raise HTTPException(status_code=500, detail=f"Blender executable not found at: {blender_executable}")

@router.post("/build-3d-model", response_model=BuildModelResponse)
async def build_3d_model(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...)
):
    # 1. Setup Directories
    model_id = str(uuid.uuid4())
    model_dir = MODELS_DIR / model_id
    model_dir.mkdir(parents=True, exist_ok=True)
    
    input_image_path = model_dir / f"input{Path(file.filename).suffix}"
    json_path = model_dir / "data.json"
    output_glb_path = model_dir / "model.glb"
    
    # 2. Save Uploaded File
    try:
        with input_image_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")
        
    # 3. Gemini Vision Analysis
    try:
        configure_gemini()
        
        # List of models to try in order of preference
        models_to_try = [
            'gemini-2.5-pro',
            'gemini-1.5-flash',
            'gemini-1.5-flash-latest',
            'gemini-1.5-flash-001',
            'gemini-1.5-pro',
            'gemini-pro-vision'
        ]
        
        model = None
        last_error = None
        
        # Load image for Gemini
        image = Image.open(input_image_path)

        prompt = """
        Analyze this floor plan image and extract architectural data in JSON format.
        
        Extract:
        1. Walls: Start/end coordinates (pixels), thickness, height (default 2.5m).
        2. Doors: Position, width, swing direction.
        3. Windows: Position, length.
        4. Stairs: Number of steps, direction.
        5. Rooms: Name, polygon points, area.
        6. Metadata: Scale estimation (pixels per meter).

        Output JSON structure:
        {
          "metadata": { "scale": number, "units": "meters" },
          "walls": [ { "start": [x,y], "end": [x,y], "thickness": float, "height": float } ],
          "doors": [ { "position": [x,y], "width": float, "swing": "inward/outward" } ],
          "windows": [ { "position": [x,y], "length": float } ],
          "stairs": [ { "steps": int, "direction": "up/down" } ],
          "rooms": [ { "name": "string", "polygon": [[x,y],...], "area": float } ]
        }
        
        Return ONLY valid JSON. Do not include markdown formatting like ```json ... ```.
        """

        response = None
        for model_name in models_to_try:
            try:
                print(f"Trying Gemini model: {model_name}")
                model = genai.GenerativeModel(model_name)
                response = model.generate_content([prompt, image])
                print(f"Successfully generated with {model_name}")
                break
            except Exception as e:
                print(f"Failed with {model_name}: {str(e)}")
                last_error = e
                continue
        
        if not response:
            raise HTTPException(status_code=500, detail=f"All Gemini models failed. Last error: {str(last_error)}")
        
        # Clean response text (remove markdown if present)
        json_content = response.text.strip()
        if json_content.startswith("```json"):
            json_content = json_content[7:]
        if json_content.endswith("```"):
            json_content = json_content[:-3]
        
        extracted_data = json.loads(json_content)
        
        # Save JSON
        with open(json_path, "w") as f:
            json.dump(extracted_data, f, indent=2)
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"Gemini Error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI analysis failed: {str(e)}")


    # 4. Run Blender Generation
    # Note: Running synchronously for now to return the result, 
    # but for production this should be a background task with polling/websocket
    try:
        run_blender_script(model_id, json_path, output_glb_path)
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Model generation failed: {str(e)}")

    # 5. Return Response
    # Construct relative path for frontend
    relative_model_path = f"/models/{model_id}/model.glb"
    
    return {
        "status": "success",
        "modelPath": relative_model_path,
        "json_data": extracted_data
    }
