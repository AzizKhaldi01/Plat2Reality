import cv2
import numpy as np
from PIL import Image
from pathlib import Path

class ImageProcessor:
    """Utility class for loading and preprocessing floor plan images."""

    def load_image(self, path: str) -> np.ndarray:
        """Load image from file path.

        Supports JPEG, PNG, and PDF (first page).
        Returns an OpenCV BGR image.
        """
        ext = Path(path).suffix.lower()
        if ext == ".pdf":
            # Convert first page of PDF to image using pdf2image (optional)
            try:
                from pdf2image import convert_from_path
            except ImportError as e:
                raise RuntimeError("pdf2image is required for PDF support. Install with 'pip install pdf2image poppler-utils'.") from e
            pil_image = convert_from_path(path, first_page=1, fmt="png")[0]
            image = cv2.cvtColor(np.array(pil_image), cv2.COLOR_RGB2BGR)
        else:
            image = cv2.imread(path, cv2.IMREAD_COLOR)
            if image is None:
                raise FileNotFoundError(f"Unable to read image at {path}")
        return image

    def preprocess(self, image: np.ndarray) -> np.ndarray:
        """Preprocess image for computer vision pipeline.

        Steps:
        1. Convert to grayscale
        2. Gaussian blur (remove noise)
        3. Adaptive thresholding
        4. Morphological closing to close gaps
        """
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        # Adaptive threshold to handle varying lighting
        thresh = cv2.adaptiveThreshold(
            blurred,
            255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY_INV,
            11,
            2,
        )
        # Morphological closing (dilate then erode) to close small gaps
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
        closed = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)
        return closed
