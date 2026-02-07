"""Image recognition engine using OpenCV template matching."""
import cv2
import numpy as np
from PIL import Image, ImageGrab
import os
import time
import uuid
from typing import Optional, Tuple, List, Dict
from config import settings


class ImageRecognition:
    """Handles screen capture and template matching for UI element detection."""

    def __init__(self):
        self.screenshot_dir = settings.SCREENSHOTS_DIR
        self.template_dir = settings.TEMPLATES_DIR
        self.default_threshold = settings.IMAGE_MATCH_THRESHOLD

    def capture_full_screen(self) -> str:
        """Capture the full screen and save to file."""
        screenshot = ImageGrab.grab()
        filename = f"screen_{uuid.uuid4().hex[:8]}_{int(time.time())}.png"
        filepath = os.path.join(self.screenshot_dir, filename)
        screenshot.save(filepath, quality=settings.SCREENSHOT_QUALITY)
        return filepath

    def capture_region(self, x: int, y: int, width: int, height: int) -> Tuple[str, str]:
        """
        Capture a screen region.
        Returns (full_screenshot_path, cropped_template_path)
        """
        # Capture full screen
        screenshot = ImageGrab.grab()
        full_path = os.path.join(
            self.screenshot_dir,
            f"screen_{uuid.uuid4().hex[:8]}.png"
        )
        screenshot.save(full_path)

        # Crop the region as template
        region = screenshot.crop((x, y, x + width, y + height))
        template_path = os.path.join(
            self.template_dir,
            f"template_{uuid.uuid4().hex[:8]}.png"
        )
        region.save(template_path)

        return full_path, template_path

    def find_element(
        self,
        template_path: str,
        threshold: float = None,
        region: Optional[Dict] = None
    ) -> Optional[Dict]:
        """
        Find a UI element on screen using template matching.
        
        Returns dict with {x, y, width, height, confidence} or None if not found.
        """
        if threshold is None:
            threshold = self.default_threshold

        # Capture current screen
        if region:
            screenshot = ImageGrab.grab(bbox=(
                region["x"], region["y"],
                region["x"] + region["width"],
                region["y"] + region["height"]
            ))
            offset_x, offset_y = region["x"], region["y"]
        else:
            screenshot = ImageGrab.grab()
            offset_x, offset_y = 0, 0

        # Convert to OpenCV format
        screen_np = np.array(screenshot)
        screen_gray = cv2.cvtColor(screen_np, cv2.COLOR_RGB2GRAY)

        # Load template
        template = cv2.imread(template_path, cv2.IMREAD_GRAYSCALE)
        if template is None:
            return None

        h, w = template.shape

        # Template matching
        result = cv2.matchTemplate(screen_gray, template, cv2.TM_CCOEFF_NORMED)
        min_val, max_val, min_loc, max_loc = cv2.minMaxLoc(result)

        if max_val >= threshold:
            match_x = max_loc[0] + offset_x
            match_y = max_loc[1] + offset_y
            return {
                "x": match_x,
                "y": match_y,
                "width": w,
                "height": h,
                "center_x": match_x + w // 2,
                "center_y": match_y + h // 2,
                "confidence": float(max_val),
            }
        return None

    def find_all_elements(
        self,
        template_path: str,
        threshold: float = None,
        region: Optional[Dict] = None
    ) -> List[Dict]:
        """Find all occurrences of a template on screen."""
        if threshold is None:
            threshold = self.default_threshold

        if region:
            screenshot = ImageGrab.grab(bbox=(
                region["x"], region["y"],
                region["x"] + region["width"],
                region["y"] + region["height"]
            ))
            offset_x, offset_y = region["x"], region["y"]
        else:
            screenshot = ImageGrab.grab()
            offset_x, offset_y = 0, 0

        screen_np = np.array(screenshot)
        screen_gray = cv2.cvtColor(screen_np, cv2.COLOR_RGB2GRAY)

        template = cv2.imread(template_path, cv2.IMREAD_GRAYSCALE)
        if template is None:
            return []

        h, w = template.shape
        result = cv2.matchTemplate(screen_gray, template, cv2.TM_CCOEFF_NORMED)
        locations = np.where(result >= threshold)

        matches = []
        for pt in zip(*locations[::-1]):
            match_x = pt[0] + offset_x
            match_y = pt[1] + offset_y
            confidence = float(result[pt[1], pt[0]])
            matches.append({
                "x": match_x,
                "y": match_y,
                "width": w,
                "height": h,
                "center_x": match_x + w // 2,
                "center_y": match_y + h // 2,
                "confidence": confidence,
            })

        # Remove overlapping matches (non-maximum suppression)
        return self._nms(matches, overlap_threshold=0.5)

    def _nms(self, matches: List[Dict], overlap_threshold: float = 0.5) -> List[Dict]:
        """Non-maximum suppression to remove overlapping detections."""
        if not matches:
            return []

        sorted_matches = sorted(matches, key=lambda m: m["confidence"], reverse=True)
        keep = []

        while sorted_matches:
            best = sorted_matches.pop(0)
            keep.append(best)
            sorted_matches = [
                m for m in sorted_matches
                if self._iou(best, m) < overlap_threshold
            ]

        return keep

    def _iou(self, a: Dict, b: Dict) -> float:
        """Calculate Intersection over Union between two rectangles."""
        x1 = max(a["x"], b["x"])
        y1 = max(a["y"], b["y"])
        x2 = min(a["x"] + a["width"], b["x"] + b["width"])
        y2 = min(a["y"] + a["height"], b["y"] + b["height"])

        if x2 <= x1 or y2 <= y1:
            return 0.0

        intersection = (x2 - x1) * (y2 - y1)
        area_a = a["width"] * a["height"]
        area_b = b["width"] * b["height"]
        union = area_a + area_b - intersection

        return intersection / union if union > 0 else 0.0

    def highlight_match(
        self,
        screenshot_path: str,
        match: Dict,
        output_path: Optional[str] = None
    ) -> str:
        """Draw a rectangle around the matched element on a screenshot."""
        img = cv2.imread(screenshot_path)
        if img is None:
            return screenshot_path

        cv2.rectangle(
            img,
            (match["x"], match["y"]),
            (match["x"] + match["width"], match["y"] + match["height"]),
            (0, 255, 0),
            2
        )

        if output_path is None:
            output_path = os.path.join(
                self.screenshot_dir,
                f"highlight_{uuid.uuid4().hex[:8]}.png"
            )

        cv2.imwrite(output_path, img)
        return output_path


# Global instance
image_recognition = ImageRecognition()
