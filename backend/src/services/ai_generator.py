import os
import json
import requests
import base64
from typing import Dict, Any

class AIGenerator:
    def __init__(self):
        self.api_key = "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"
        self.api_url = "https://api.openai.com/v1/chat/completions"
        self.model = "gpt-4o-mini"

    def enhance_model(self, model_data: Dict[str, Any], image_path: str, prompt: str) -> Dict[str, Any]:
        """
        Enhance the 3D model data using AI analysis of the floor plan and user prompt.
        """
        # HARDCODED FOR TESTING AS REQUESTED
        print("Using hardcoded AI response for testing...")
        ai_config = {
          "global_settings": {
            "theme": "Modern Minimalist",
            "wallHeight": 9,
            "globalWallColor": "#F5F5F5",
            "globalFloorColor": "#D2B48C"
          },
          "rooms": [
            {
              "id": "room_0",
              "type": "bedroom",
              "name": "Master Bedroom",
              "wallColor": "#E0F7FA", 
              "floorColor": "#8D6E63",
              "furniture": [
                {
                  "type": "bed",
                  "category": "bed",
                  "color": "#1A237E",
                  "dimensions": { "width": 5, "height": 2, "depth": 6.5 },
                  "position": { "x": 0, "y": 0, "z": 0 },
                  "position_hint": "center"
                },
                {
                  "type": "nightstand",
                  "category": "storage",
                  "color": "#3949AB",
                  "dimensions": { "width": 1.5, "height": 2, "depth": 1.5 },
                  "position": { "x": 4, "y": 0, "z": 0 },
                  "position_hint": "wall"
                }
              ],
              "lights": [
                {
                  "type": "point",
                  "color": "#FFF9C4",
                  "intensity": 0.8,
                  "position": { "x": 0, "y": 8, "z": 0 }
                }
              ]
            },
            {
              "id": "room_1",
              "type": "kitchen",
              "name": "Kitchen",
              "wallColor": "#FFFFFF",
              "floorColor": "#EEEEEE",
              "furniture": [
                {
                  "type": "dining_table",
                  "category": "table",
                  "color": "#5D4037",
                  "dimensions": { "width": 4, "height": 2.5, "depth": 4 },
                  "position": { "x": 0, "y": 0, "z": 0 },
                  "position_hint": "center"
                }
              ],
              "lights": [
                {
                  "type": "spot",
                  "color": "#FFFFFF",
                  "intensity": 1.0,
                  "position": { "x": 0, "y": 8, "z": 0 }
                }
              ]
            }
          ]
        }

        # Merge AI config into model data
        model_data["ai_config"] = ai_config
        
        # Map room types
        if "rooms" in ai_config and "rooms" in model_data:
            for i, ai_room in enumerate(ai_config["rooms"]):
                if i < len(model_data["rooms"]):
                    model_data["rooms"][i]["type"] = ai_room.get("type", "unknown")
                    model_data["rooms"][i]["name"] = ai_room.get("name", "Room")
                    model_data["rooms"][i]["ai_furniture"] = ai_room.get("furniture", [])
                    model_data["rooms"][i]["ai_materials"] = {
                        "wallColor": ai_room.get("wallColor"),
                        "floorColor": ai_room.get("floorColor")
                    }

        return model_data
