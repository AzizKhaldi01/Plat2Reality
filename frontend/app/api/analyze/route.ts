import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  console.log("\n========================================");
  console.log("🚀 NEW FLOOR PLAN ANALYSIS REQUEST (GEMINI)");
  console.log("========================================\n");

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const promptText = formData.get("prompt") as string || "";
    const width = formData.get("width") as string;
    const height = formData.get("height") as string;

    console.log("📁 File Information:");
    console.log(`   - Name: ${file?.name}`);
    console.log(`   - Type: ${file?.type}`);
    console.log(`   - Size: ${file?.size ? (file.size / 1024).toFixed(2) : 0} KB`);
    if (width && height) {
      console.log(`   - Dimensions: ${width}x${height}`);
    }
    console.log(`\n💬 Custom Prompt: "${promptText || '(none)'}"\n`);

    if (!file) {
      console.error("❌ ERROR: No file uploaded");
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const apiKey = "AIzaSyBYZaHvF6FYy19d05kIhfZcTqX5Fe4yHGo"

    if (!apiKey) {
      console.error("❌ ERROR: GOOGLE_API_KEY is not set");
      return NextResponse.json({ error: "GOOGLE_API_KEY is not set" }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    // Using gemini-1.5-flash for speed and efficiency
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        responseMimeType: "application/json"
      }
    });

    console.log("🔄 Converting image to base64...");
    const buffer = await file.arrayBuffer();
    const base64Image = Buffer.from(buffer).toString("base64");
    const mimeType = file.type;
    const base64Length = base64Image.length;
    console.log(`   ✅ Base64 length: ${base64Length} characters (${(base64Length / 1024).toFixed(2)} KB)`);

    const prompt = `
      Analyze this floor plan image and extract the following data in JSON format.
      ${width && height ? `The image dimensions are ${width}x${height} pixels. Use this coordinate system for all positions.` : ''}
      
      The JSON structure must be exactly as follows:
      {
        "metadata": {
          "imageWidth": number,
          "imageHeight": number,
          "estimatedScale": number, // pixels per meter
          "scaleInfo": string // e.g. "1cm = 1m"
        },
        "walls": [
          {
            "id": string,
            "start": [x, y],
            "end": [x, y],
            "thickness": number, // in pixels
            "type": "exterior" | "interior"
          }
        ],
        "doors": [
          {
            "id": string,
            "position": [x, y],
            "width": number,
            "angle": number, // in degrees
            "type": "single" | "double" | "sliding"
          }
        ],
        "windows": [
          {
            "id": string,
            "position": [x, y],
            "width": number,
            "height": number,
            "angle": number
          }
        ],
        "stairs": [
          {
            "id": string,
            "boundingBox": [[x,y], [x,y], [x,y], [x,y]],
            "stepCount": number,
            "direction": "up" | "down"
          }
        ],
        "rooms": [
          {
            "id": string,
            "polygon": [[x,y], [x,y], ...],
            "label": string,
            "area": number, // in square pixels
            "center": [x, y]
          }
        ]
      }

      Additional instructions:
      - Estimate the scale if not explicitly stated.
      - Coordinates should be in pixels relative to the image.
      - Be precise with wall start and end points.
      - Detect all visible rooms and label them (e.g., "bedroom", "kitchen", "bathroom").
      - ${promptText}
      
      Return ONLY the JSON.
    `;

    console.log("\n📤 SENDING TO GEMINI:");
    console.log("=====================================");
    console.log("Model: gemini-1.5-flash");
    console.log("\n📝 Prompt Text:");
    console.log("-------------------------------------");
    console.log(prompt);
    console.log("-------------------------------------");
    console.log(`\n🖼️  Image: data:${mimeType};base64,[${base64Length} chars]`);
    console.log("=====================================\n");

    console.log("⏳ Waiting for Gemini response...\n");
    const startTime = Date.now();

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Image,
          mimeType: mimeType
        }
      }
    ]);

    const response = await result.response;
    const text = response.text();

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    console.log(`✅ Gemini Response Received (${duration}s)`);
    console.log("\n📥 RESPONSE FROM GEMINI:");
    console.log("=====================================");
    console.log("\n📄 Raw Response:");
    console.log("-------------------------------------");
    console.log(text);
    console.log("-------------------------------------");
    console.log("=====================================\n");

    console.log("\n🔍 Attempting to parse JSON...");
    try {
      const jsonStr = text.replace(/```json\n?|\n?```/g, "").trim();
      const data = JSON.parse(jsonStr);

      // Enforce correct dimensions if known
      if (width && height) {
        data.metadata = {
          ...data.metadata,
          imageWidth: parseInt(width),
          imageHeight: parseInt(height)
        };
      }

      console.log("✅ JSON parsed successfully!");
      console.log("\n📊 Extracted Data Summary:");
      console.log(`   - Walls: ${data.walls?.length || 0}`);
      console.log(`   - Doors: ${data.doors?.length || 0}`);
      console.log(`   - Windows: ${data.windows?.length || 0}`);
      console.log(`   - Stairs: ${data.stairs?.length || 0}`);
      console.log(`   - Rooms: ${data.rooms?.length || 0}`);

      if (data.rooms && data.rooms.length > 0) {
        console.log("\n🏠 Room Details:");
        data.rooms.forEach((room: any, idx: number) => {
          console.log(`   ${idx + 1}. ${room.label || 'Unlabeled'} (${room.id})`);
        });
      }

      console.log("\n========================================");
      console.log("✅ ANALYSIS COMPLETE - RETURNING DATA");
      console.log("========================================\n");

      return NextResponse.json(data);
    } catch (e) {
      console.error("\n❌ JSON PARSING FAILED!");
      console.error("Error:", e);
      console.error("\nCleaned string that failed to parse:");
      console.error(text);
      console.error("\n========================================\n");

      return NextResponse.json({
        error: "Failed to parse AI response",
        raw: text
      }, { status: 500 });
    }

  } catch (error) {
    console.error("\n❌ ERROR PROCESSING FLOOR PLAN:");
    console.error("=====================================");
    console.error(error);
    console.error("=====================================\n");

    return NextResponse.json({
      error: "Internal server error",
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}
