"""RPA action implementations."""
import pyautogui
import time
import subprocess
import platform
from typing import Optional, Dict, Any
from engine.image_recognition import image_recognition


# Safety configuration
pyautogui.FAILSAFE = True
pyautogui.PAUSE = 0.3


class ActionRegistry:
    """Registry and executor for RPA actions."""

    def __init__(self):
        self.actions = {
            "click": self.action_click,
            "double_click": self.action_double_click,
            "right_click": self.action_right_click,
            "type_text": self.action_type_text,
            "hotkey": self.action_hotkey,
            "wait": self.action_wait,
            "screenshot": self.action_screenshot,
            "open_app": self.action_open_app,
            "mouse_move": self.action_mouse_move,
            "scroll": self.action_scroll,
            "image_click": self.action_image_click,
            "image_wait": self.action_image_wait,
        }

    def execute(self, action_type: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Execute an action by type with given parameters."""
        action_fn = self.actions.get(action_type)
        if not action_fn:
            raise ValueError(f"Unknown action type: {action_type}")
        return action_fn(**params)

    def get_available_actions(self):
        """Return list of available actions with their parameter descriptions."""
        return {
            "click": {
                "description": "Click at coordinates or on an image-matched element",
                "params": {"x": "int", "y": "int", "clicks": "int (default 1)"}
            },
            "double_click": {
                "description": "Double-click at coordinates",
                "params": {"x": "int", "y": "int"}
            },
            "right_click": {
                "description": "Right-click at coordinates",
                "params": {"x": "int", "y": "int"}
            },
            "type_text": {
                "description": "Type text with optional interval between characters",
                "params": {"text": "str", "interval": "float (default 0.02)"}
            },
            "hotkey": {
                "description": "Press a keyboard shortcut",
                "params": {"keys": "list[str]"}
            },
            "wait": {
                "description": "Wait for specified seconds",
                "params": {"seconds": "float"}
            },
            "screenshot": {
                "description": "Take a screenshot",
                "params": {"region": "dict (optional)"}
            },
            "open_app": {
                "description": "Open an application",
                "params": {"app_path": "str"}
            },
            "mouse_move": {
                "description": "Move mouse to coordinates",
                "params": {"x": "int", "y": "int", "duration": "float (default 0.3)"}
            },
            "scroll": {
                "description": "Scroll mouse wheel",
                "params": {"clicks": "int", "x": "int (optional)", "y": "int (optional)"}
            },
            "image_click": {
                "description": "Find an element by image and click on it",
                "params": {"template_path": "str", "threshold": "float (default 0.8)", "offset_x": "int (default 0)", "offset_y": "int (default 0)"}
            },
            "image_wait": {
                "description": "Wait for an element to appear on screen",
                "params": {"template_path": "str", "timeout": "int (default 30)", "threshold": "float (default 0.8)"}
            },
        }

    # --- Action implementations ---

    def action_click(self, x: int, y: int, clicks: int = 1, **kwargs) -> Dict:
        """Click at coordinates."""
        pyautogui.click(x, y, clicks=clicks)
        return {"success": True, "action": "click", "x": x, "y": y}

    def action_double_click(self, x: int, y: int, **kwargs) -> Dict:
        """Double click at coordinates."""
        pyautogui.doubleClick(x, y)
        return {"success": True, "action": "double_click", "x": x, "y": y}

    def action_right_click(self, x: int, y: int, **kwargs) -> Dict:
        """Right click at coordinates."""
        pyautogui.rightClick(x, y)
        return {"success": True, "action": "right_click", "x": x, "y": y}

    def action_type_text(self, text: str, interval: float = 0.02, **kwargs) -> Dict:
        """Type text."""
        pyautogui.typewrite(text, interval=interval)
        return {"success": True, "action": "type_text", "length": len(text)}

    def action_hotkey(self, keys: list, **kwargs) -> Dict:
        """Press keyboard shortcut."""
        pyautogui.hotkey(*keys)
        return {"success": True, "action": "hotkey", "keys": keys}

    def action_wait(self, seconds: float, **kwargs) -> Dict:
        """Wait for specified time."""
        time.sleep(seconds)
        return {"success": True, "action": "wait", "seconds": seconds}

    def action_screenshot(self, region: Optional[Dict] = None, **kwargs) -> Dict:
        """Take a screenshot."""
        if region:
            path = image_recognition.capture_region(
                region["x"], region["y"], region["width"], region["height"]
            )
        else:
            path = image_recognition.capture_full_screen()
        return {"success": True, "action": "screenshot", "path": path}

    def action_open_app(self, app_path: str, **kwargs) -> Dict:
        """Open an application."""
        system = platform.system()
        if system == "Darwin":  # macOS
            subprocess.Popen(["open", app_path])
        elif system == "Windows":
            subprocess.Popen([app_path])
        else:  # Linux
            subprocess.Popen([app_path])
        time.sleep(1)  # Wait for app to start
        return {"success": True, "action": "open_app", "app": app_path}

    def action_mouse_move(self, x: int, y: int, duration: float = 0.3, **kwargs) -> Dict:
        """Move mouse to position."""
        pyautogui.moveTo(x, y, duration=duration)
        return {"success": True, "action": "mouse_move", "x": x, "y": y}

    def action_scroll(self, clicks: int, x: Optional[int] = None, y: Optional[int] = None, **kwargs) -> Dict:
        """Scroll mouse wheel."""
        if x is not None and y is not None:
            pyautogui.scroll(clicks, x, y)
        else:
            pyautogui.scroll(clicks)
        return {"success": True, "action": "scroll", "clicks": clicks}

    def action_image_click(
        self,
        template_path: str,
        threshold: float = 0.8,
        offset_x: int = 0,
        offset_y: int = 0,
        **kwargs
    ) -> Dict:
        """Find element by image template and click on it."""
        match = image_recognition.find_element(template_path, threshold)
        if match is None:
            return {"success": False, "action": "image_click", "error": "Element not found on screen"}

        click_x = match["center_x"] + offset_x
        click_y = match["center_y"] + offset_y
        pyautogui.click(click_x, click_y)

        return {
            "success": True,
            "action": "image_click",
            "match": match,
            "clicked_at": {"x": click_x, "y": click_y}
        }

    def action_image_wait(
        self,
        template_path: str,
        timeout: int = 30,
        threshold: float = 0.8,
        **kwargs
    ) -> Dict:
        """Wait for an element to appear on screen."""
        start_time = time.time()
        while time.time() - start_time < timeout:
            match = image_recognition.find_element(template_path, threshold)
            if match:
                return {
                    "success": True,
                    "action": "image_wait",
                    "match": match,
                    "waited": round(time.time() - start_time, 2)
                }
            time.sleep(0.5)

        return {
            "success": False,
            "action": "image_wait",
            "error": f"Element not found within {timeout}s timeout"
        }


# Global registry
action_registry = ActionRegistry()
