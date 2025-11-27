import math
from typing import Tuple, List, Dict

class GeometryUtils:
    @staticmethod
    def distance(p1: Dict, p2: Dict) -> float:
        return math.hypot(p2["x"] - p1["x"], p2["y"] - p1["y"])

    @staticmethod
    def midpoint(p1: Dict, p2: Dict) -> Tuple[float, float]:
        return ((p1["x"] + p2["x"]) / 2.0, (p1["y"] + p2["y"]) / 2.0)

    @staticmethod
    def angle_between(p1: Dict, p2: Dict) -> float:
        """Return angle in radians from p1 to p2 (for wall rotation)."""
        return math.atan2(p2["y"] - p1["y"], p2["x"] - p1["x"])

    @staticmethod
    def scale_points(points: List[Dict], scale: float) -> List[Dict]:
        """Scale a list of points by a factor (world units)."""
        return [{"x": p["x"] * scale, "y": p["y"] * scale} for p in points]
