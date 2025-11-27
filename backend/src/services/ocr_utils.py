import cv2
import numpy as np
from typing import List, Tuple, Optional

class OCRTextRemover:
    """Remove text from floor plan images using OCR detection."""
    
    def __init__(self):
        self.tesseract_available = self._check_tesseract()
    
    def _check_tesseract(self) -> bool:
        """Check if Tesseract OCR is available."""
        try:
            import pytesseract
            # Try to get version to verify it's installed
            pytesseract.get_tesseract_version()
            return True
        except Exception:
            return False
    
    def remove_text_regions(self, image: np.ndarray) -> np.ndarray:
        """Remove text regions from image using OCR detection.
        
        Args:
            image: Binary image with text and walls
            
        Returns:
            Image with text regions masked out
        """
        if not self.tesseract_available:
            print("Warning: Tesseract not available, skipping OCR text removal")
            return image
        
        try:
            import pytesseract
            from PIL import Image as PILImage
            
            # Convert to PIL Image for pytesseract
            if len(image.shape) == 2:
                pil_image = PILImage.fromarray(image)
            else:
                pil_image = PILImage.fromarray(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))
            
            # Get bounding boxes of text
            data = pytesseract.image_to_data(pil_image, output_type=pytesseract.Output.DICT)
            
            # Create mask for text regions
            result = image.copy()
            n_boxes = len(data['text'])
            
            for i in range(n_boxes):
                # Filter out empty detections and low confidence
                if int(data['conf'][i]) > 30 and data['text'][i].strip():
                    x, y, w, h = data['left'][i], data['top'][i], data['width'][i], data['height'][i]
                    
                    # Add padding to ensure complete text removal
                    padding = 5
                    x = max(0, x - padding)
                    y = max(0, y - padding)
                    w = min(image.shape[1] - x, w + 2 * padding)
                    h = min(image.shape[0] - y, h + 2 * padding)
                    
                    # Mask out text region
                    if len(result.shape) == 2:
                        cv2.rectangle(result, (x, y), (x + w, y + h), 0, -1)
                    else:
                        cv2.rectangle(result, (x, y), (x + w, y + h), (0, 0, 0), -1)
            
            return result
            
        except Exception as e:
            print(f"OCR text removal failed: {e}")
            return image
    
    def detect_dimension_lines(self, image: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """Detect dimension lines (lines with nearby text/arrows).
        
        Returns:
            List of bounding boxes for dimension line regions
        """
        # Detect arrows and text clusters to identify dimension lines
        # This is a simplified heuristic - dimension lines typically have:
        # 1. A line
        # 2. Small text nearby (measurements)
        # 3. Sometimes arrows at ends
        
        dimension_regions = []
        
        # Find small text regions that might be measurements
        contours, _ = cv2.findContours(image, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        for contour in contours:
            area = cv2.contourArea(contour)
            x, y, w, h = cv2.boundingRect(contour)
            
            # Small, elongated components might be dimension text
            if 50 < area < 500 and max(w, h) / (min(w, h) + 1) > 2:
                # Expand region to include nearby line
                padding = 20
                dimension_regions.append((
                    max(0, x - padding),
                    max(0, y - padding),
                    min(image.shape[1], x + w + padding),
                    min(image.shape[0], y + h + padding)
                ))
        
        return dimension_regions
