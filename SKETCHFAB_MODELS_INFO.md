# Sketchfab 3D Model Integration - Important Note

## Current Status

The Sketchfab furniture selector is working and displays models, but **downloading GLB files from Sketchfab requires authentication**.

## Why You're Seeing Cubes

When you select a Sketchfab model, it's added to the scene but displays as a cube because:
1. Sketchfab's download API requires OAuth authentication
2. Many models are only available for viewing, not downloading
3. The GLB download URLs need proper API tokens

## Solutions

### Option 1: Use Local GLB Models (Recommended)
Download furniture models manually and place them in `public/models/`:

```bash
# Example sources for free GLB models:
- https://sketchfab.com/feed (download manually with "Download 3D Model" button)
- https://poly.pizza/ (Google Poly archive)
- https://www.cgtrader.com/free-3d-models (filter by GLB/GLTF)
```

Then update the model map in `three-builder.ts`:
```typescript
const MODEL_MAP: Record<string, string> = {
  'chair': '/models/chair.glb',
  'table': '/models/table.glb',
  'bed': '/models/bed.glb',
  // etc...
};
```

### Option 2: Use Sketchfab Viewer Embed
Instead of downloading, embed Sketchfab's 3D viewer:
- This works without authentication
- Models display in an iframe
- Limited interaction within your 3D scene

### Option 3: Implement Sketchfab OAuth
Full implementation requires:
1. Register app at https://sketchfab.com/developers
2. Implement OAuth flow
3. Use authenticated API to download models

## Current Behavior

- ✅ Browse Sketchfab models with thumbnails
- ✅ Search functionality
- ✅ Select and add to scene
- ⚠️ Models display as cubes (placeholder)
- ❌ Actual 3D models not loaded (requires auth)

## Recommended Next Steps

1. **Download 5-10 furniture GLB files** from Sketchfab manually
2. **Place them in** `public/models/`
3. **Update the selector** to use local files instead of Sketchfab API
4. **Or**: Keep Sketchfab for browsing, but download models you want to use

Would you like me to:
- A) Set up a local furniture library with downloaded models?
- B) Implement a hybrid approach (browse Sketchfab, use local models)?
- C) Find a different free 3D model API that allows direct downloads?
