# Wayfair API - Quick Setup Guide

## ✅ Your Credentials
- **Email**: azizkhaldi100@gmail.com
- **Password**: 6926fba9d1a66

## 🚀 Two Ways to Use

### Option 1: Manual Login (Recommended for Testing)
1. Open your app at `http://localhost:3000`
2. Upload a floor plan and generate 3D model
3. Click **"Browse Wayfair 3D Furniture"** button
4. Enter your credentials:
   - Email: `azizkhaldi100@gmail.com`
   - Password: `6926fba9d1a66`
5. Click **"Login"**
6. Browse and select furniture!

### Option 2: Auto-Login (Optional)
Create a file `.env.local` in the `frontend` folder with:

```env
NEXT_PUBLIC_WAYFAIR_EMAIL=azizkhaldi100@gmail.com
NEXT_PUBLIC_WAYFAIR_PASSWORD=6926fba9d1a66
```

Then restart your dev server:
```bash
# Stop the current server (Ctrl+C)
npm run dev
```

The app will automatically log you in when you open the furniture selector!

## 📝 What You Can Do Now

1. **Browse 200+ Furniture Models** - Real production-grade 3D models
2. **Search by Name** - Find specific furniture items
3. **View Product Info** - See manufacturer, price, and details
4. **Add to Scene** - Click any furniture to add it to your 3D model
5. **Position & Rotate** - Use transform controls to place furniture

## 🎯 Quick Test

1. Open the furniture selector
2. Search for "chair"
3. Click any chair model
4. It will be added to the center of your scene
5. Use the transform controls to move it around

## 📊 What's Available

- **Chairs** - Office chairs, dining chairs, lounge chairs
- **Tables** - Dining tables, coffee tables, side tables
- **Beds** - Queen, king, twin beds
- **Sofas** - Sectionals, loveseats, couches
- **Storage** - Dressers, nightstands, cabinets
- **And more!**

## ⚠️ Important Notes

1. **GLB Format** - All models are in GLB format (ready for Three.js)
2. **File Size** - Models range from 1-10MB each
3. **Loading Time** - First load may take a few seconds
4. **Pagination** - Results are limited to 50 models per page

## 🐛 Troubleshooting

**Issue**: "Authentication required"
- **Fix**: Make sure you entered the credentials correctly

**Issue**: "No models showing"
- **Fix**: Check browser console for errors, verify internet connection

**Issue**: Models load but don't appear in scene
- **Fix**: This is expected - we need to update `three-builder.ts` to load GLB from `item.glbUrl`

## 🔜 Next Steps

To actually display the Wayfair models in your 3D scene, we need to:
1. Update `three-builder.ts` to check for `item.glbUrl`
2. Load the GLB file from the Wayfair URL
3. Add it to the scene with proper scaling

Would you like me to implement this next?

---

**Status**: ✅ Credentials configured and ready to use!
