import cv2
import numpy as np
from typing import List, Dict

class FeatureDetector:
    """Detect doors and windows from a preprocessed binary floor plan image.
    Simple template matching based on typical symbols.
    """

    def __init__(self):
        # Parameters for detection; can be tuned
        self.door_min_width = 20
        self.door_max_width = 120
        self.window_min_width = 20
        self.window_max_width = 120

    def detect_doors(self, binary_image: np.ndarray, walls: List[Dict]) -> List[Dict]:
        """Detect doors by finding gaps in walls that match typical door size.
        """
        # Find vertical gaps in walls (simplified approach)
        doors = []
        # Use morphological operations to find gaps
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
        dilated = cv2.dilate(binary_image, kernel, iterations=1)
        # Subtract original to get potential gaps
        gaps = cv2.subtract(dilated, binary_image)
        contours, _ = cv2.findContours(gaps, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for idx, cnt in enumerate(contours):
            x, y, w, h = cv2.boundingRect(cnt)
            if self.door_min_width <= w <= self.door_max_width:
                door = {
                    "id": f"d{idx+1}",
                    "position": {"x": x + w // 2, "y": y + h // 2},
                    "width": w,
                    "height": h,
                    "wallId": None,  # Optional linking to nearest wall
                    "type": "single"
                }
                doors.append(door)
        return doors

    def detect_windows(self, binary_image: np.ndarray, walls: List[Dict]) -> List[Dict]:
        """Detect windows by finding parallel line pairs within walls.
        """
        windows = []
        # Find horizontal gaps similar to doors but narrower
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
        dilated = cv2.dilate(binary_image, kernel, iterations=1)
        gaps = cv2.subtract(dilated, binary_image)
        contours, _ = cv2.findContours(gaps, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for idx, cnt in enumerate(contours):
            x, y, w, h = cv2.boundingRect(cnt)
            if self.window_min_width <= w <= self.window_max_width:
                window = {
                    "id": f"w{idx+1}",
                    "position": {"x": x + w // 2, "y": y + h // 2},
                    "width": w,
                    "height": h,
                    "wallId": None,
                    "type": "standard"
                }
                windows.append(window)
        return windows
