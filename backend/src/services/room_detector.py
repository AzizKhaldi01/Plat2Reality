import cv2
import numpy as np
from typing import List, Dict

class RoomDetector:
    """Detect rooms (enclosed spaces) from preprocessed binary image and walls.
    Returns a list of room dictionaries with bounds and area.
    """

    def __init__(self):
        self.min_room_area = 5000  # pixels, adjust based on image resolution

    def detect_rooms(self, binary_image: np.ndarray, walls: List[Dict]) -> List[Dict]:
        """Detect rooms using contour detection.
        
        Args:
            binary_image: Preprocessed binary image (walls are white)
            walls: List of wall dictionaries (unused for basic contour detection)
        Returns:
            List of room dicts: {"id", "bounds", "area"}
        """
        # Invert image: walls become black, interior white for flood fill
        inv = cv2.bitwise_not(binary_image)
        # Find contours of white regions (rooms)
        contours, _ = cv2.findContours(inv, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        rooms = []
        for idx, cnt in enumerate(contours):
            area = cv2.contourArea(cnt)
            if area < self.min_room_area:
                continue
            # Approximate polygon for bounds
            epsilon = 0.02 * cv2.arcLength(cnt, True)
            approx = cv2.approxPolyDP(cnt, epsilon, True)
            # Convert points to list of dicts
            bounds = [{"x": int(pt[0][0]), "y": int(pt[0][1])} for pt in approx]
            room = {
                "id": f"r{idx+1}",
                "bounds": bounds,
                "area": float(area)
            }
            rooms.append(room)
        return rooms
