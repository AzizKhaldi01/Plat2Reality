# Backend 3D Model Generation - Setup & Usage Guide

## 1. Setup Requirements

### Environment Variables
Ensure your `.env` file in `backend/` has:
```bash
GEMINI_API_KEY=AIza...
BLENDER_PATH="C:\Program Files\Blender Foundation\Blender 3.6\blender.exe" # Adjust path
MODELS_DIR=./models
```

### Dependencies
Install Python packages:
```bash
cd backend
pip install -r requirements.txt
```

## 2. API Usage

### Endpoint
`POST /api/floorplan/build-3d-model`

### Request
Multipart form-data with a single file field named `file`.

### Example Curl
```bash
curl -X POST "http://localhost:8000/api/floorplan/build-3d-model" \
  -H "accept: application/json" \
  -H "Content-Type: multipart/form-data" \
  -F "file=@floorplan.jpg"
```

### Response
```json
{
  "status": "success",
  "modelPath": "/models/550e8400-e29b-41d4-a716-446655440000/model.glb",
  "json_data": {
    "metadata": { "scale": 50, "units": "meters" },
    "walls": [...],
    "rooms": [...]
  }
}
```

## 3. Testing

1. **Start Server**:
   ```bash
   cd backend
   uvicorn main:app --reload
   ```

2. **Upload Floor Plan**:
   Use Postman or Curl to send a floor plan image to the endpoint.

3. **Check Output**:
   - Verify `backend/models/<uuid>/` contains `input.jpg`, `data.json`, and `model.glb`.
   - Open `model.glb` in a 3D viewer (e.g., https://gltf-viewer.donmccurdy.com/).

## 4. Troubleshooting

- **Blender not found**: Check `BLENDER_PATH` in `.env`.
- **Gemini Error**: Check `GEMINI_API_KEY` and quota.
- **Generation Failed**: Check console logs for Blender output errors.
