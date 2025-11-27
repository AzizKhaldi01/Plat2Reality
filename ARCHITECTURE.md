# Plat2Reality - Architecture Documentation

## System Overview

Plat2Reality is a full-stack web application that converts 2D floor plan images into interactive 3D models using computer vision and WebGL rendering.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                             │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Next.js 14 App Router                                 │ │
│  │  ├── Upload Component (react-dropzone)                 │ │
│  │  ├── 3D Viewport (React Three Fiber)                   │ │
│  │  ├── Control Panel (Settings & Export)                 │ │
│  │  └── State Management (Zustand)                        │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                            │
                    HTTP/REST API
                            │
┌─────────────────────────────────────────────────────────────┐
│                         Backend                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  FastAPI Server                                        │ │
│  │  ├── Upload Endpoint                                   │ │
│  │  ├── Process Endpoint                                  │ │
│  │  ├── Export Endpoint                                   │ │
│  │  └── CORS Middleware                                   │ │
│  └────────────────────────────────────────────────────────┘ │
│                            │                                 │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Computer Vision Pipeline                              │ │
│  │  ├── Image Preprocessing (OpenCV)                      │ │
│  │  ├── Wall Detection (Hough Transform)                  │ │
│  │  ├── Room Segmentation (Contour Detection)             │ │
│  │  ├── Door Detection (Template Matching)                │ │
│  │  └── Window Detection (Pattern Recognition)            │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Technology Stack

### Frontend Technologies

| Technology | Purpose | Version |
|------------|---------|---------|
| Next.js | React framework with SSR/SSG | 14.x |
| React | UI library | 18.x |
| TypeScript | Type safety | 5.x |
| Three.js | 3D rendering engine | 0.160+ |
| React Three Fiber | React renderer for Three.js | 8.x |
| Drei | Three.js helpers | 9.x |
| Tailwind CSS | Utility-first CSS | 3.x |
| shadcn/ui | UI component library | Latest |
| Zustand | State management | 4.x |
| react-dropzone | File upload | 14.x |

### Backend Technologies

| Technology | Purpose | Version |
|------------|---------|---------|
| Python | Programming language | 3.9+ |
| FastAPI | Web framework | 0.104+ |
| OpenCV | Computer vision | 4.8+ |
| NumPy | Numerical computing | 1.24+ |
| Pillow (PIL) | Image processing | 10.0+ |
| scikit-image | Image processing algorithms | 0.21+ |
| python-multipart | File upload handling | 0.0.6+ |
| uvicorn | ASGI server | 0.24+ |

## Data Flow

### 1. Image Upload Flow

```
User selects file
    ↓
react-dropzone validates file
    ↓
Preview displayed in UI
    ↓
User clicks "Generate 3D Model"
    ↓
FormData sent to POST /api/upload
    ↓
Backend saves file temporarily
    ↓
Returns file_id to frontend
```

### 2. Processing Flow

```
Frontend sends file_id to POST /api/process
    ↓
Backend loads image from uploads/
    ↓
┌─────────────────────────────────────┐
│  Computer Vision Pipeline           │
│  1. Preprocessing                   │
│     - Grayscale conversion          │
│     - Gaussian blur                 │
│     - Adaptive thresholding         │
│     - Morphological operations      │
│  2. Wall Detection                  │
│     - Hough Line Transform          │
│     - Line merging & filtering      │
│     - Wall thickness estimation     │
│  3. Room Segmentation               │
│     - Contour detection             │
│     - Polygon approximation         │
│     - Area calculation              │
│  4. Door Detection                  │
│     - Arc detection                 │
│     - Gap analysis in walls         │
│     - Size classification           │
│  5. Window Detection                │
│     - Pattern matching              │
│     - Wall break detection          │
│     - Dimension extraction          │
└─────────────────────────────────────┘
    ↓
Generate JSON structure
    ↓
Return to frontend
```

### 3. 3D Rendering Flow

```
Frontend receives JSON data
    ↓
Parse walls, rooms, doors, windows
    ↓
┌─────────────────────────────────────┐
│  Three.js Geometry Generation       │
│  1. Create wall meshes              │
│     - BoxGeometry for each wall     │
│     - Apply materials               │
│  2. Create floor meshes             │
│     - PlaneGeometry per room        │
│     - UV mapping for textures       │
│  3. Create door meshes              │
│     - Frame + panel groups          │
│     - Position in wall openings     │
│  4. Create window meshes            │
│     - Frame + glass groups          │
│     - Transparent material          │
│  5. Add lighting                    │
│     - Ambient light                 │
│     - Directional light + shadows   │
└─────────────────────────────────────┘
    ↓
Render in React Three Fiber Canvas
    ↓
User interacts with OrbitControls
```

## Component Architecture

### Frontend Components

```
app/
├── page.tsx                    # Main application page
├── layout.tsx                  # Root layout with metadata
└── api/
    └── [...]/route.ts          # API proxy routes (optional)

components/
├── FloorPlanUploader.tsx       # File upload UI
│   ├── Drag-and-drop zone
│   ├── File validation
│   └── Preview display
│
├── Scene3D.tsx                 # Three.js scene container
│   ├── Canvas setup
│   ├── Camera configuration
│   ├── Lighting setup
│   └── OrbitControls
│
├── Model3D.tsx                 # 3D model renderer
│   ├── Wall meshes
│   ├── Floor meshes
│   ├── Door meshes
│   └── Window meshes
│
├── ControlPanel.tsx            # Settings sidebar
│   ├── Upload section
│   ├── Settings sliders
│   ├── View controls
│   └── Export buttons
│
├── Viewport.tsx                # 3D viewport wrapper
│   ├── Loading states
│   ├── Error handling
│   └── Grid/axis helpers
│
└── ui/                         # shadcn/ui components
    ├── button.tsx
    ├── slider.tsx
    ├── select.tsx
    └── ...
```

### Backend Services

```
src/
├── main.py                     # FastAPI application entry
├── routes/
│   └── floorplan.py            # API route handlers
│       ├── upload_floorplan()
│       ├── process_floorplan()
│       └── export_model()
│
├── services/
│   ├── image_processor.py      # Image preprocessing
│   │   ├── load_image()
│   │   ├── to_grayscale()
│   │   ├── denoise()
│   │   └── threshold()
│   │
│   ├── wall_detector.py        # Wall detection
│   │   ├── detect_lines()
│   │   ├── merge_lines()
│   │   └── estimate_thickness()
│   │
│   ├── room_detector.py        # Room segmentation
│   │   ├── find_contours()
│   │   ├── identify_rooms()
│   │   └── calculate_area()
│   │
│   └── feature_detector.py     # Doors & windows
│       ├── detect_doors()
│       └── detect_windows()
│
└── utils/
    ├── geometry.py             # Geometric calculations
    └── export.py               # Model export utilities
```

## API Specification

### Endpoints

#### POST /api/upload
Upload a floor plan image.

**Request:**
- Content-Type: `multipart/form-data`
- Body: `file` (image file)

**Response:**
```json
{
  "file_id": "uuid-string",
  "filename": "floorplan.png",
  "size": 1024000
}
```

#### POST /api/process
Process uploaded floor plan and generate 3D data.

**Request:**
```json
{
  "file_id": "uuid-string",
  "settings": {
    "wall_height": 9,
    "wall_thickness": 0.5
  }
}
```

**Response:**
```json
{
  "metadata": {
    "scale": "1:100",
    "units": "feet",
    "totalArea": 1200
  },
  "walls": [...],
  "rooms": [...],
  "doors": [...],
  "windows": [...]
}
```

#### POST /api/export
Export 3D model in specified format.

**Request:**
```json
{
  "model_data": {...},
  "format": "glb"
}
```

**Response:**
- Binary file download (GLB/OBJ)

## Computer Vision Algorithms

### 1. Wall Detection Algorithm

```python
def detect_walls(image):
    # Step 1: Preprocessing
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.Canny(blurred, 50, 150)
    
    # Step 2: Hough Line Transform
    lines = cv2.HoughLinesP(
        edges,
        rho=1,
        theta=np.pi/180,
        threshold=100,
        minLineLength=50,
        maxLineGap=10
    )
    
    # Step 3: Merge parallel/collinear lines
    merged_lines = merge_similar_lines(lines)
    
    # Step 4: Estimate wall thickness
    walls = estimate_wall_thickness(merged_lines)
    
    return walls
```

### 2. Room Detection Algorithm

```python
def detect_rooms(image, walls):
    # Step 1: Create binary mask from walls
    mask = create_wall_mask(walls)
    
    # Step 2: Find contours (enclosed areas)
    contours, _ = cv2.findContours(
        mask,
        cv2.RETR_EXTERNAL,
        cv2.CHAIN_APPROX_SIMPLE
    )
    
    # Step 3: Filter by area (remove noise)
    rooms = []
    for contour in contours:
        area = cv2.contourArea(contour)
        if area > MIN_ROOM_AREA:
            polygon = cv2.approxPolyDP(contour, 0.01 * cv2.arcLength(contour, True), True)
            rooms.append({
                'bounds': polygon,
                'area': area
            })
    
    return rooms
```

### 3. Door Detection Algorithm

```python
def detect_doors(image, walls):
    doors = []
    
    # Method 1: Arc detection for swing doors
    circles = cv2.HoughCircles(
        image,
        cv2.HOUGH_GRADIENT,
        dp=1,
        minDist=20,
        param1=50,
        param2=30,
        minRadius=15,
        maxRadius=40
    )
    
    # Method 2: Gap detection in walls
    for wall in walls:
        gaps = find_gaps_in_wall(wall, image)
        for gap in gaps:
            if is_door_sized(gap):
                doors.append(create_door_from_gap(gap, wall))
    
    return doors
```

## 3D Geometry Generation

### Wall Mesh Creation

```typescript
function createWallMesh(wall: Wall): THREE.Mesh {
  const length = distance(wall.start, wall.end);
  const geometry = new THREE.BoxGeometry(
    length,
    wall.height,
    wall.thickness
  );
  
  const material = new THREE.MeshStandardMaterial({
    color: 0xF5F5F5,
    roughness: 0.8,
    metalness: 0.2
  });
  
  const mesh = new THREE.Mesh(geometry, material);
  
  // Position and rotate
  const midpoint = getMidpoint(wall.start, wall.end);
  mesh.position.set(midpoint.x, wall.height / 2, midpoint.y);
  mesh.rotation.y = getAngle(wall.start, wall.end);
  
  return mesh;
}
```

### Door Mesh Creation

```typescript
function createDoorMesh(door: Door): THREE.Group {
  const group = new THREE.Group();
  
  // Door frame
  const frameGeometry = new THREE.BoxGeometry(
    door.width + 0.2,
    door.height + 0.2,
    0.1
  );
  const frameMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
  const frame = new THREE.Mesh(frameGeometry, frameMaterial);
  
  // Door panel
  const panelGeometry = new THREE.BoxGeometry(
    door.width,
    door.height,
    0.05
  );
  const panel = new THREE.Mesh(panelGeometry, frameMaterial);
  panel.position.z = 0.05;
  
  group.add(frame, panel);
  group.position.set(door.position.x, door.height / 2, door.position.y);
  
  return group;
}
```

## State Management

### Zustand Store Structure

```typescript
interface AppState {
  // Upload state
  uploadedFile: File | null;
  fileId: string | null;
  
  // Processing state
  isProcessing: boolean;
  processingProgress: number;
  
  // Model data
  modelData: FloorPlanData | null;
  
  // Settings
  settings: {
    wallHeight: number;
    wallThickness: number;
    showCeiling: boolean;
    showMeasurements: boolean;
    materialPreset: string;
  };
  
  // Camera state
  cameraView: 'perspective' | 'top' | 'isometric';
  
  // Actions
  setUploadedFile: (file: File) => void;
  processFloorPlan: () => Promise<void>;
  updateSettings: (settings: Partial<Settings>) => void;
  resetCamera: () => void;
  exportModel: (format: string) => Promise<void>;
}
```

## Performance Optimizations

### Frontend

1. **Geometry Instancing**: Reuse geometries for similar walls
2. **Material Sharing**: Single material instance per type
3. **Lazy Loading**: Load Three.js only when needed
4. **Memoization**: React.memo for expensive components
5. **Web Workers**: Offload JSON parsing to worker thread

### Backend

1. **Image Caching**: Cache processed images
2. **Async Processing**: Use async/await for I/O operations
3. **Numpy Vectorization**: Vectorized operations for speed
4. **Memory Management**: Clear large arrays after use
5. **Response Compression**: Gzip JSON responses

## Security Considerations

1. **File Upload Validation**:
   - File type whitelist (JPEG, PNG, PDF only)
   - File size limit (10MB)
   - Virus scanning (optional)

2. **CORS Configuration**:
   - Whitelist specific origins
   - Credentials handling

3. **Input Sanitization**:
   - Validate all user inputs
   - Prevent path traversal attacks

4. **Rate Limiting**:
   - Limit requests per IP
   - Prevent DoS attacks

## Deployment Architecture

### Development
```
Frontend: localhost:3000 (Next.js dev server)
Backend: localhost:8000 (Uvicorn)
```

### Production (Recommended)
```
Frontend: Vercel/Netlify (Static + SSR)
Backend: AWS EC2/Google Cloud Run (Docker container)
Storage: AWS S3 (Uploaded files)
CDN: CloudFront (Static assets)
```

## Monitoring & Logging

### Frontend
- Error tracking: Sentry
- Analytics: Google Analytics / Plausible
- Performance: Web Vitals

### Backend
- Logging: Python logging module
- Monitoring: Prometheus + Grafana
- Error tracking: Sentry

## Future Architecture Enhancements

1. **Database Layer**: PostgreSQL for user data and model storage
2. **Authentication**: JWT-based auth with OAuth providers
3. **Queue System**: Celery for async processing
4. **Caching Layer**: Redis for processed results
5. **Microservices**: Separate CV processing service
6. **WebSocket**: Real-time processing updates
7. **CDN Integration**: Faster asset delivery
8. **ML Models**: TensorFlow.js for enhanced detection

---

Last Updated: 2025-11-26
Version: 1.0.0
