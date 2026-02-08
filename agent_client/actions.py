"""RPA Agent 客户端 — RPA 动作实现（基于 pyautogui）。

此模块为 Agent 端的完整动作实现，功能与 backend/engine/actions.py 一致，
但不依赖后端的 config/database 模块，可独立运行在任意工作站上。
"""
import pyautogui
import time
import subprocess
import platform
import os
from typing import Optional, Dict, Any

# 安全配置
pyautogui.FAILSAFE = True
pyautogui.PAUSE = 0.3


class ImageRecognition:
    """轻量级图像识别引擎。"""

    def __init__(self, screenshots_dir: str, templates_dir: str, threshold: float = 0.8):
        self.screenshot_dir = screenshots_dir
        self.template_dir = templates_dir
        self.default_threshold = threshold

    def capture_full_screen(self) -> str:
        import uuid as _uuid
        from PIL import ImageGrab
        screenshot = ImageGrab.grab()
        filename = f"screen_{_uuid.uuid4().hex[:8]}_{int(time.time())}.png"
        filepath = os.path.join(self.screenshot_dir, filename)
        screenshot.save(filepath)
        return filepath

    def capture_region(self, x: int, y: int, width: int, height: int) -> str:
        import uuid as _uuid
        from PIL import ImageGrab
        screenshot = ImageGrab.grab()
        region = screenshot.crop((x, y, x + width, y + height))
        filepath = os.path.join(self.screenshot_dir, f"region_{_uuid.uuid4().hex[:8]}.png")
        region.save(filepath)
        return filepath

    def find_element(self, template_path: str, threshold: float = None) -> Optional[Dict]:
        if threshold is None:
            threshold = self.default_threshold
        try:
            import cv2
            import numpy as np
            from PIL import ImageGrab
        except ImportError:
            return None

        screenshot = ImageGrab.grab()
        screen_np = np.array(screenshot)
        screen_gray = cv2.cvtColor(screen_np, cv2.COLOR_RGB2GRAY)
        template = cv2.imread(template_path, cv2.IMREAD_GRAYSCALE)
        if template is None:
            return None
        h, w = template.shape
        result = cv2.matchTemplate(screen_gray, template, cv2.TM_CCOEFF_NORMED)
        _, max_val, _, max_loc = cv2.minMaxLoc(result)
        if max_val >= threshold:
            return {
                "x": max_loc[0], "y": max_loc[1],
                "width": w, "height": h,
                "center_x": max_loc[0] + w // 2,
                "center_y": max_loc[1] + h // 2,
                "confidence": float(max_val),
            }
        return None


# 延迟初始化
_image_recognition: Optional[ImageRecognition] = None


def _get_image_recognition() -> ImageRecognition:
    global _image_recognition
    if _image_recognition is None:
        try:
            from .config import config
        except ImportError:
            from config import config  # type: ignore
        _image_recognition = ImageRecognition(
            config.SCREENSHOTS_DIR, config.TEMPLATES_DIR, config.IMAGE_MATCH_THRESHOLD,
        )
    return _image_recognition


class ActionRegistry:
    """RPA 动作注册表与执行器。"""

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
            "open_url": self.action_open_url,
            "mouse_move": self.action_mouse_move,
            "scroll": self.action_scroll,
            "image_click": self.action_image_click,
            "image_wait": self.action_image_wait,
            "relative_click": self.action_relative_click,
            "relative_double_click": self.action_relative_double_click,
            "relative_right_click": self.action_relative_right_click,
            "relative_input": self.action_relative_input,
        }

    def execute(self, action_type: str, params: Dict[str, Any]) -> Dict[str, Any]:
        action_fn = self.actions.get(action_type)
        if not action_fn:
            raise ValueError(f"未知动作类型: {action_type}")
        return action_fn(**params)

    # ---- 基础动作 ----

    def action_click(self, x: int, y: int, clicks: int = 1, **kw) -> Dict:
        pyautogui.click(x, y, clicks=clicks)
        return {"success": True, "action": "click", "x": x, "y": y}

    def action_double_click(self, x: int, y: int, **kw) -> Dict:
        pyautogui.doubleClick(x, y)
        return {"success": True, "action": "double_click", "x": x, "y": y}

    def action_right_click(self, x: int, y: int, **kw) -> Dict:
        pyautogui.rightClick(x, y)
        return {"success": True, "action": "right_click", "x": x, "y": y}

    def action_type_text(self, text: str, interval: float = 0.02, use_clipboard: bool = False, **kw) -> Dict:
        has_non_ascii = any(ord(c) > 127 for c in text)
        if has_non_ascii or use_clipboard:
            system = platform.system()
            if system == "Darwin":
                proc = subprocess.Popen(["pbcopy"], stdin=subprocess.PIPE)
                proc.communicate(text.encode("utf-8"))
                time.sleep(0.1)
                pyautogui.hotkey("command", "v")
            elif system == "Windows":
                proc = subprocess.Popen(["clip"], stdin=subprocess.PIPE)
                proc.communicate(text.encode("utf-16le"))
                time.sleep(0.1)
                pyautogui.hotkey("ctrl", "v")
            else:
                proc = subprocess.Popen(["xclip", "-selection", "clipboard"], stdin=subprocess.PIPE)
                proc.communicate(text.encode("utf-8"))
                time.sleep(0.1)
                pyautogui.hotkey("ctrl", "v")
            time.sleep(0.3)
            method = "clipboard"
        else:
            pyautogui.typewrite(text, interval=interval)
            method = "typewrite"
        return {"success": True, "action": "type_text", "length": len(text), "method": method}

    def action_hotkey(self, keys: list, **kw) -> Dict:
        pyautogui.hotkey(*keys)
        return {"success": True, "action": "hotkey", "keys": keys}

    def action_wait(self, seconds: float, **kw) -> Dict:
        time.sleep(seconds)
        return {"success": True, "action": "wait", "seconds": seconds}

    def action_screenshot(self, region: Optional[Dict] = None, filename: Optional[str] = None, **kw) -> Dict:
        ir = _get_image_recognition()
        if isinstance(region, dict) and all(k in region for k in ("x", "y", "width", "height")):
            path = ir.capture_region(region["x"], region["y"], region["width"], region["height"])
        else:
            path = ir.capture_full_screen()
        if filename and path:
            import shutil
            dest = os.path.join(os.path.dirname(path), filename)
            shutil.move(path, dest)
            path = dest
        return {"success": True, "action": "screenshot", "path": path}

    def action_open_app(self, app_path: str, url: Optional[str] = None, **kw) -> Dict:
        system = platform.system()
        if system == "Darwin":
            cmd = ["open", "-a", app_path] + ([url] if url else [])
        elif system == "Windows":
            cmd = [app_path] + ([url] if url else [])
        else:
            cmd = [app_path] + ([url] if url else [])
        subprocess.Popen(cmd)
        time.sleep(2)
        return {"success": True, "action": "open_app", "app": app_path}

    def action_open_url(self, url: str, browser: str = "Google Chrome", **kw) -> Dict:
        system = platform.system()
        if system == "Darwin":
            subprocess.Popen(["open", "-a", browser, url])
        elif system == "Windows":
            subprocess.Popen(["start", url], shell=True)
        else:
            subprocess.Popen(["xdg-open", url])
        time.sleep(2)
        return {"success": True, "action": "open_url", "url": url}

    def action_mouse_move(self, x: int, y: int, duration: float = 0.3, **kw) -> Dict:
        pyautogui.moveTo(x, y, duration=duration)
        return {"success": True, "action": "mouse_move", "x": x, "y": y}

    def action_scroll(self, clicks: int, x: Optional[int] = None, y: Optional[int] = None, **kw) -> Dict:
        if x is not None and y is not None:
            pyautogui.scroll(clicks, x, y)
        else:
            pyautogui.scroll(clicks)
        return {"success": True, "action": "scroll", "clicks": clicks}

    # ---- 图像匹配动作 ----

    def action_image_click(self, template_path: str, threshold: float = 0.8, offset_x: int = 0, offset_y: int = 0, **kw) -> Dict:
        ir = _get_image_recognition()
        match = ir.find_element(template_path, threshold)
        if not match:
            return {"success": False, "action": "image_click", "error": "屏幕上未找到目标元素"}
        cx, cy = match["center_x"] + offset_x, match["center_y"] + offset_y
        pyautogui.click(cx, cy)
        return {"success": True, "action": "image_click", "match": match, "clicked_at": {"x": cx, "y": cy}}

    def action_image_wait(self, template_path: str, timeout: int = 30, threshold: float = 0.8, **kw) -> Dict:
        ir = _get_image_recognition()
        start = time.time()
        while time.time() - start < timeout:
            match = ir.find_element(template_path, threshold)
            if match:
                return {"success": True, "action": "image_wait", "match": match, "waited": round(time.time() - start, 2)}
            time.sleep(0.5)
        return {"success": False, "action": "image_wait", "error": f"等待 {timeout}s 超时"}

    # ---- 窗口相对坐标动作 ----

    @staticmethod
    def _find_window_bounds(window_title: str) -> Optional[Dict[str, int]]:
        system = platform.system()
        if system == "Darwin":
            try:
                from Quartz import CGWindowListCopyWindowInfo, kCGWindowListOptionOnScreenOnly, kCGWindowListExcludeDesktopElements, kCGNullWindowID
                windows = CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements, kCGNullWindowID)
                if windows:
                    best, best_area = None, 0
                    search = window_title.lower()
                    for win in windows:
                        owner = (win.get("kCGWindowOwnerName") or "").lower()
                        name = (win.get("kCGWindowName") or "").lower()
                        if search not in owner and search not in name:
                            continue
                        b = win.get("kCGWindowBounds", {})
                        w, h = int(b.get("Width", 0)), int(b.get("Height", 0))
                        if w < 50 or h < 50:
                            continue
                        area = w * h
                        if area > best_area:
                            best_area = area
                            best = {"x": int(b.get("X", 0)), "y": int(b.get("Y", 0)), "width": w, "height": h}
                    if best:
                        return best
            except ImportError:
                pass
            # AppleScript 后备
            script = f'''tell application "System Events"
repeat with proc in (every process whose background only is false)
    repeat with win in (every window of proc)
        if name of win contains "{window_title}" then
            set winPos to position of win
            set winSize to size of win
            return (item 1 of winPos as text) & "," & (item 2 of winPos as text) & "," & (item 1 of winSize as text) & "," & (item 2 of winSize as text)
        end if
    end repeat
end repeat
end tell'''
            try:
                result = subprocess.run(["osascript", "-e", script], capture_output=True, text=True, timeout=5)
                if result.returncode == 0 and result.stdout.strip():
                    parts = result.stdout.strip().split(",")
                    if len(parts) == 4:
                        return {"x": int(parts[0]), "y": int(parts[1]), "width": int(parts[2]), "height": int(parts[3])}
            except Exception:
                pass
        elif system == "Windows":
            try:
                import pygetwindow as gw
                wins = gw.getWindowsWithTitle(window_title)
                if wins:
                    w = wins[0]
                    return {"x": w.left, "y": w.top, "width": w.width, "height": w.height}
            except ImportError:
                pass
        return None

    def _resolve_relative_position(self, window_title: str, rel_x: float, rel_y: float, offset_x: int = 0, offset_y: int = 0, **kw) -> Dict:
        abs_x_fallback = kw.get("abs_x")
        abs_y_fallback = kw.get("abs_y")
        rel_valid = 0 <= rel_x <= 1 and 0 <= rel_y <= 1
        bounds = self._find_window_bounds(window_title)
        if bounds and rel_valid:
            return {"abs_x": int(bounds["x"] + bounds["width"] * rel_x + offset_x), "abs_y": int(bounds["y"] + bounds["height"] * rel_y + offset_y), "window_bounds": bounds}
        if abs_x_fallback is not None and abs_y_fallback is not None:
            return {"abs_x": abs_x_fallback + offset_x, "abs_y": abs_y_fallback + offset_y, "window_bounds": bounds or {}}
        if bounds is None:
            raise ValueError(f"未找到标题包含 '{window_title}' 的窗口")
        return {"abs_x": int(bounds["x"] + bounds["width"] * rel_x + offset_x), "abs_y": int(bounds["y"] + bounds["height"] * rel_y + offset_y), "window_bounds": bounds}

    def action_relative_click(self, window_title: str, rel_x: float, rel_y: float, offset_x: int = 0, offset_y: int = 0, clicks: int = 1, **kw) -> Dict:
        pos = self._resolve_relative_position(window_title, rel_x, rel_y, offset_x, offset_y, **kw)
        pyautogui.click(pos["abs_x"], pos["abs_y"], clicks=clicks)
        return {"success": True, "action": "relative_click", "abs": {"x": pos["abs_x"], "y": pos["abs_y"]}}

    def action_relative_double_click(self, window_title: str, rel_x: float, rel_y: float, offset_x: int = 0, offset_y: int = 0, **kw) -> Dict:
        pos = self._resolve_relative_position(window_title, rel_x, rel_y, offset_x, offset_y, **kw)
        pyautogui.doubleClick(pos["abs_x"], pos["abs_y"])
        return {"success": True, "action": "relative_double_click", "abs": {"x": pos["abs_x"], "y": pos["abs_y"]}}

    def action_relative_right_click(self, window_title: str, rel_x: float, rel_y: float, offset_x: int = 0, offset_y: int = 0, **kw) -> Dict:
        pos = self._resolve_relative_position(window_title, rel_x, rel_y, offset_x, offset_y, **kw)
        pyautogui.rightClick(pos["abs_x"], pos["abs_y"])
        return {"success": True, "action": "relative_right_click", "abs": {"x": pos["abs_x"], "y": pos["abs_y"]}}

    def action_relative_input(self, window_title: str, rel_x: float, rel_y: float, text: str, offset_x: int = 0, offset_y: int = 0, **kw) -> Dict:
        pos = self._resolve_relative_position(window_title, rel_x, rel_y, offset_x, offset_y, **kw)
        pyautogui.click(pos["abs_x"], pos["abs_y"])
        time.sleep(0.3)
        self.action_type_text(text)
        return {"success": True, "action": "relative_input", "abs": {"x": pos["abs_x"], "y": pos["abs_y"]}, "text_length": len(text)}


# 全局实例
action_registry = ActionRegistry()
