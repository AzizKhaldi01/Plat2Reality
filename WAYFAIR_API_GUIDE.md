# Wayfair 3D Model API Integration Guide

## Overview
Your application now supports fetching real 3D furniture models from Wayfair's production-grade API.

## Setup Instructions

### 1. Anonymous Access (Demo Mode)
No registration required. Limited to a few models for testing.

```typescript
import { wayfairAPI } from '@/lib/wayfair-api';

// Use demo mode (default)
wayfairAPI.useDemoMode();

// Fetch available models
const models = await wayfairAPI.fetchModels();
console.log(models);
```

### 2. Registered Access (200+ Models)
Requires email registration for expanded model library.

**Step 1: Register**
```bash
curl -X POST "https://api.wayfair.com/v1/3dapi/sign_up?email=your@email.com"
```

You'll receive an email with a password.

**Step 2: Configure in your app**
```typescript
import { wayfairAPI } from '@/lib/wayfair-api';

// Set credentials
wayfairAPI.setCredentials('your@email.com', 'password-from-email');

// Fetch models
const models = await wayfairAPI.fetchModels();
```

### 3. Enterprise Access (30k+ Models)
Contact: next3dapi@wayfair.com

## API Response Format

```json
[
  {
    "product": {
      "sku": "ABC123",
      "name": "Modern Dining Table",
      "manufacturer": "Wayfair",
      "price": 299.99,
      "url": "https://www.wayfair.com/..."
    },
    "model": {
      "model_id": "12345",
      "glb": "https://api.wayfair.com/models/12345.glb",
      "obj": "https://api.wayfair.com/models/12345.zip"
    }
  }
]
```

## Usage Examples

### Search by Category
```typescript
const tables = await wayfairAPI.searchByCategory('table');
const chairs = await wayfairAPI.searchByCategory('chair');
```

### Fetch Specific SKUs
```typescript
const models = await wayfairAPI.fetchModelsBySKU(['ABC123', 'DEF456']);
```

### Download GLB File
```typescript
const model = models[0];
const blob = await wayfairAPI.downloadGLB(model.model.glb);

// Use with GLTFLoader
const url = URL.createObjectURL(blob);
loader.load(url, (gltf) => {
    scene.add(gltf.scene);
});
```

## Integration with AI Generator

The Wayfair API can be integrated with your AI furniture suggestions:

1. AI suggests "dining table"
2. Search Wayfair API for matching models
3. Load the GLB directly into the scene
4. Apply AI-suggested colors and positioning

## Next Steps

1. **Register for API access** to get 200+ models
2. **Update `.env`** with your credentials (optional):
   ```
   NEXT_PUBLIC_WAYFAIR_EMAIL=your@email.com
   NEXT_PUBLIC_WAYFAIR_PASSWORD=your-password
   ```
3. **Test the integration** by fetching models in your app

## Files Created

- `frontend/lib/wayfair-api.ts` - Main API service
- `frontend/lib/three-builder.ts` - Updated with Wayfair support (needs fixing)

## Important Notes

- GLB format is recommended (OBJ is deprecated)
- Results are paginated (50 models per page)
- Anonymous endpoint: `https://api.wayfair.com/v1/3dapi/models_demo`
- Registered endpoint: `https://api.wayfair.com/v1/3dapi/models`
- Models can be viewed at: https://sandbox.babylonjs.com/

## Troubleshooting

**Issue**: "401 Unauthorized"
- **Solution**: Check your email/password credentials

**Issue**: "No models returned"
- **Solution**: Try demo mode first to verify API is working

**Issue**: "CORS error"
- **Solution**: Proxy the request through your backend if needed
