import cv2
import numpy as np
from typing import List, Dict, Tuple, Optional
from scipy.spatial.distance import cdist
from skimage.morphology import skeletonize
from .ocr_utils import OCRTextRemover

class WallDetector:
    """Detect walls from a preprocessed binary floor plan image.
    Returns a list of wall dictionaries with start/end coordinates and thickness.
    """

    def __init__(self, use_ocr: bool = True):
        # Hough parameters (will be auto-tuned based on image)
        self.min_line_length = 40
        self.max_line_gap = 15
        self.hough_threshold = 60
        
        # Merging parameters
        self.angle_threshold = 5  # degrees
        self.distance_threshold = 15  # pixels
        self.endpoint_distance_threshold = 20  # pixels for merging collinear lines
        
        # Filtering parameters
        self.min_wall_length = 25  # minimum wall length in pixels
        
        # OCR text remover
        self.use_ocr = use_ocr
        self.ocr_remover = OCRTextRemover() if use_ocr else None

    def auto_tune_parameters(self, image: np.ndarray):
        """Auto-tune detection parameters based on image characteristics."""
        height, width = image.shape[:2]
        
        # Scale min_line_length based on image size (2-3% of width)
        self.min_line_length = max(30, int(width * 0.025))
        
        # Adjust hough threshold based on image density
        white_pixels = np.sum(image > 127)
        total_pixels = height * width
        density = white_pixels / total_pixels
        
        # Higher density = need higher threshold to avoid noise
        if density > 0.3:
            self.hough_threshold = 80
        elif density > 0.15:
            self.hough_threshold = 60
        else:
            self.hough_threshold = 40
        
        print(f"Auto-tuned parameters: min_line_length={self.min_line_length}, hough_threshold={self.hough_threshold}")

    def preprocess_image(self, binary_image: np.ndarray) -> np.ndarray:
        """Remove text and small artifacts using OCR and directional filtering."""
        img = binary_image.copy()
        
        # Ensure binary
        if img.max() > 1:
            img = (img > 127).astype(np.uint8) * 255
        
        # 1. OCR-based text removal (if available)
        if self.use_ocr and self.ocr_remover and self.ocr_remover.tesseract_available:
            print("Using OCR for text removal...")
            img = self.ocr_remover.remove_text_regions(img)
        else:
            print("OCR not available, using pattern-based filtering...")
            
        # 2. Basic noise removal
        kernel_noise = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
        img = cv2.morphologyEx(img, cv2.MORPH_OPEN, kernel_noise)

        # 3. Directional Morphological Filtering (adaptive kernel size)
        height, width = img.shape[:2]
        # Scale kernel size based on image resolution
        min_structure_length = max(20, int(width * 0.015))  # ~1.5% of width
        
        # Horizontal kernel
        horizontal_kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (min_structure_length, 1))
        detect_horizontal = cv2.morphologyEx(img, cv2.MORPH_OPEN, horizontal_kernel)
        
        # Vertical kernel
        vertical_kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (1, min_structure_length))
        detect_vertical = cv2.morphologyEx(img, cv2.MORPH_OPEN, vertical_kernel)
        
        # Combine
        walls_only = cv2.bitwise_or(detect_horizontal, detect_vertical)
        
        # 4. Connect gaps
        kernel_connect = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
        walls_connected = cv2.morphologyEx(walls_only, cv2.MORPH_CLOSE, kernel_connect)
        
        # 5. Component Filtering (remove small blobs)
        num_labels, labels, stats, centroids = cv2.connectedComponentsWithStats(walls_connected, connectivity=8)
        
        # Adaptive area threshold based on image size
        min_area = max(100, int((width * height) * 0.00005))  # 0.005% of image area
        cleaned = np.zeros_like(walls_connected)
        
        for i in range(1, num_labels):
            area = stats[i, cv2.CC_STAT_AREA]
            width_comp = stats[i, cv2.CC_STAT_WIDTH]
            height_comp = stats[i, cv2.CC_STAT_HEIGHT]
            
            # Keep components that are large enough OR very elongated (likely walls)
            aspect_ratio = max(width_comp, height_comp) / (min(width_comp, height_comp) + 1)
            if area > min_area or (aspect_ratio > 8 and area > 50):
                cleaned[labels == i] = 255
                
        # 6. Skeletonization
        cleaned_bool = cleaned > 127
        skeleton = skeletonize(cleaned_bool)
        skeleton = (skeleton.astype(np.uint8) * 255)
        
        # Final dilation
        kernel_final = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
        final_img = cv2.dilate(skeleton, kernel_final, iterations=1)
        
        return final_img

    def detect_doors(self, binary_image: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """Detect door openings (gaps in walls)."""
        # Detect circles (door arcs)
        circles = cv2.HoughCircles(
            binary_image,
            cv2.HOUGH_GRADIENT,
            dp=1,
            minDist=30,
            param1=50,
            param2=30,
            minRadius=10,
            maxRadius=50
        )
        
        door_regions = []
        if circles is not None:
            circles = np.uint16(np.around(circles))
            for circle in circles[0, :]:
                x, y, r = circle
                # Define door region as bounding box
                door_regions.append((x - r, y - r, x + r, y + r))
        
        return door_regions

    def is_near_door(self, line: np.ndarray, door_regions: List[Tuple]) -> bool:
        """Check if a line segment is near a door region."""
        x1, y1, x2, y2 = line
        line_points = [(x1, y1), (x2, y2), ((x1+x2)//2, (y1+y2)//2)]
        
        for door in door_regions:
            dx1, dy1, dx2, dy2 = door
            for px, py in line_points:
                if dx1 <= px <= dx2 and dy1 <= py <= dy2:
                    return True
        return False

    def calculate_angle(self, line: np.ndarray) -> float:
        """Calculate angle of line in degrees."""
        x1, y1, x2, y2 = line
        return np.degrees(np.arctan2(y2 - y1, x2 - x1)) % 180

    def calculate_distance_to_line(self, point: Tuple[int, int], line: np.ndarray) -> float:
        """Calculate perpendicular distance from point to line."""
        x1, y1, x2, y2 = line
        px, py = point
        
        # Line equation: ax + by + c = 0
        a = y2 - y1
        b = x1 - x2
        c = x2 * y1 - x1 * y2
        
        distance = abs(a * px + b * py + c) / (np.sqrt(a**2 + b**2) + 1e-6)
        return distance

    def are_lines_similar(self, line1: np.ndarray, line2: np.ndarray) -> bool:
        """Check if two lines are similar (parallel and close)."""
        angle1 = self.calculate_angle(line1)
        angle2 = self.calculate_angle(line2)
        
        # Check angle similarity
        angle_diff = min(abs(angle1 - angle2), 180 - abs(angle1 - angle2))
        if angle_diff > self.angle_threshold:
            return False
        
        # Check distance between lines
        x1_1, y1_1, x2_1, y2_1 = line1
        x1_2, y1_2, x2_2, y2_2 = line2
        
        dist1 = self.calculate_distance_to_line((x1_2, y1_2), line1)
        dist2 = self.calculate_distance_to_line((x2_2, y2_2), line1)
        
        avg_dist = (dist1 + dist2) / 2
        return avg_dist < self.distance_threshold

    def merge_collinear_lines(self, line1: np.ndarray, line2: np.ndarray) -> np.ndarray:
        """Merge two collinear lines into one."""
        x1_1, y1_1, x2_1, y2_1 = line1
        x1_2, y1_2, x2_2, y2_2 = line2
        
        # Find the two most distant points
        points = np.array([[x1_1, y1_1], [x2_1, y2_1], [x1_2, y1_2], [x2_2, y2_2]])
        distances = cdist(points, points)
        max_idx = np.unravel_index(np.argmax(distances), distances.shape)
        
        p1 = points[max_idx[0]]
        p2 = points[max_idx[1]]
        
        return np.array([p1[0], p1[1], p2[0], p2[1]])

    def merge_duplicate_walls(self, lines: np.ndarray) -> np.ndarray:
        """Merge duplicate and overlapping wall segments."""
        if len(lines) == 0:
            return lines
        
        merged = []
        used = set()
        
        for i, line1 in enumerate(lines):
            if i in used:
                continue
            
            current_line = line1.copy()
            merged_any = True
            
            while merged_any:
                merged_any = False
                for j, line2 in enumerate(lines):
                    if j == i or j in used:
                        continue
                    
                    if self.are_lines_similar(current_line, line2):
                        # Check if endpoints are close (collinear segments)
                        x1_1, y1_1, x2_1, y2_1 = current_line
                        x1_2, y1_2, x2_2, y2_2 = line2
                        
                        endpoints1 = [(x1_1, y1_1), (x2_1, y2_1)]
                        endpoints2 = [(x1_2, y1_2), (x2_2, y2_2)]
                        
                        min_endpoint_dist = float('inf')
                        for p1 in endpoints1:
                            for p2 in endpoints2:
                                dist = np.sqrt((p1[0] - p2[0])**2 + (p1[1] - p2[1])**2)
                                min_endpoint_dist = min(min_endpoint_dist, dist)
                        
                        if min_endpoint_dist < self.endpoint_distance_threshold:
                            current_line = self.merge_collinear_lines(current_line, line2)
                            used.add(j)
                            merged_any = True
            
            merged.append(current_line)
            used.add(i)
        
        return np.array(merged)

    def filter_short_walls(self, walls: List[Dict]) -> List[Dict]:
        """Remove walls that are too short."""
        filtered = []
        for wall in walls:
            x1, y1 = wall['start']['x'], wall['start']['y']
            x2, y2 = wall['end']['x'], wall['end']['y']
            length = np.sqrt((x2 - x1)**2 + (y2 - y1)**2)
            
            if length >= self.min_wall_length:
                filtered.append(wall)
        
        return filtered

    def detect_walls(self, binary_image: np.ndarray, thickness: float = 0.5) -> List[Dict]:
        """Detect walls using improved Hough Line Transform.

        Args:
            binary_image: Preprocessed binary image (walls are white)
            thickness: Desired wall thickness in world units (feet)
        Returns:
            List of wall dicts: {"id", "start", "end", "thickness", "height"}
        """
        # Auto-tune parameters based on image
        self.auto_tune_parameters(binary_image)
        
        # Preprocess to remove text and artifacts
        cleaned = self.preprocess_image(binary_image)
        
        # Detect door regions
        door_regions = self.detect_doors(binary_image)
        
        # Detect lines
        lines = cv2.HoughLinesP(
            cleaned,
            rho=1,
            theta=np.pi / 180,
            threshold=self.hough_threshold,
            minLineLength=self.min_line_length,
            maxLineGap=self.max_line_gap,
        )
        
        if lines is None:
            return []
        
        lines = lines[:, 0]
        
        # Filter out lines near doors
        filtered_lines = []
        for line in lines:
            if not self.is_near_door(line, door_regions):
                filtered_lines.append(line)
        
        if len(filtered_lines) == 0:
            return []
        
        filtered_lines = np.array(filtered_lines)
        
        # Merge duplicate walls
        merged_lines = self.merge_duplicate_walls(filtered_lines)
        
        # Convert to wall dictionaries
        walls = []
        for idx, line in enumerate(merged_lines):
            x1, y1, x2, y2 = map(int, line)
            wall = {
                "id":  f"w{idx+1}",
                "start": {"x": x1, "y": y1},
                "end": {"x": x2, "y": y2},
                "thickness": thickness,
                "height": 0,
                "type": "wall",
            }
            walls.append(wall)
        
        # Filter short walls
        walls = self.filter_short_walls(walls)
        
        return walls