"""RPA action implementations."""
import pyautogui
import time
import subprocess
import platform
import os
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
            "relative_click": {
                "description": "以目标窗口为基准，点击相对位置",
                "params": {"window_title": "str", "rel_x": "float (0-1)", "rel_y": "float (0-1)", "offset_x": "int (default 0)", "offset_y": "int (default 0)"}
            },
            "relative_double_click": {
                "description": "以目标窗口为基准，双击相对位置",
                "params": {"window_title": "str", "rel_x": "float (0-1)", "rel_y": "float (0-1)", "offset_x": "int (default 0)", "offset_y": "int (default 0)"}
            },
            "relative_right_click": {
                "description": "以目标窗口为基准，右键点击相对位置",
                "params": {"window_title": "str", "rel_x": "float (0-1)", "rel_y": "float (0-1)", "offset_x": "int (default 0)", "offset_y": "int (default 0)"}
            },
            "relative_input": {
                "description": "以目标窗口为基准，点击相对位置并输入文本",
                "params": {"window_title": "str", "rel_x": "float (0-1)", "rel_y": "float (0-1)", "text": "str", "offset_x": "int (default 0)", "offset_y": "int (default 0)"}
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

    def action_type_text(self, text: str, interval: float = 0.02, use_clipboard: bool = False, **kwargs) -> Dict:
        """Type text. 对于非 ASCII 文本（如中文）自动使用剪贴板粘贴。"""
        # 检测是否包含非 ASCII 字符，如果有则必须使用剪贴板
        has_non_ascii = any(ord(c) > 127 for c in text)
        if has_non_ascii or use_clipboard:
            # 使用剪贴板粘贴方式输入
            import subprocess as _sp
            # 将文本写入剪贴板
            process = _sp.Popen(['pbcopy'], stdin=_sp.PIPE)
            process.communicate(text.encode('utf-8'))
            time.sleep(0.1)
            # 使用 Cmd+V 粘贴 (macOS)
            system = platform.system()
            if system == "Darwin":
                pyautogui.hotkey('command', 'v')
            else:
                pyautogui.hotkey('ctrl', 'v')
            time.sleep(0.3)
        else:
            # 纯 ASCII 文本直接输入
            pyautogui.typewrite(text, interval=interval)
        return {"success": True, "action": "type_text", "length": len(text), "method": "clipboard" if (has_non_ascii or use_clipboard) else "typewrite"}

    def action_hotkey(self, keys: list, **kwargs) -> Dict:
        """Press keyboard shortcut."""
        pyautogui.hotkey(*keys)
        return {"success": True, "action": "hotkey", "keys": keys}

    def action_wait(self, seconds: float, **kwargs) -> Dict:
        """Wait for specified time."""
        time.sleep(seconds)
        return {"success": True, "action": "wait", "seconds": seconds}

    def action_screenshot(self, region: Optional[Dict] = None, filename: Optional[str] = None, **kwargs) -> Dict:
        """Take a screenshot."""
        if isinstance(region, dict) and all(k in region for k in ("x", "y", "width", "height")):
            path = image_recognition.capture_region(
                region["x"], region["y"], region["width"], region["height"]
            )
        else:
            path = image_recognition.capture_full_screen()
        
        # 如果指定了文件名，重命名文件
        if filename and path:
            import shutil
            dest = os.path.join(os.path.dirname(path), filename)
            shutil.move(path, dest)
            path = dest
        
        return {"success": True, "action": "screenshot", "path": path}

    def action_open_app(self, app_path: str, url: Optional[str] = None, **kwargs) -> Dict:
        """Open an application, optionally with a URL."""
        system = platform.system()
        if system == "Darwin":  # macOS
            if url:
                # 用指定应用打开 URL
                subprocess.Popen(["open", "-a", app_path, url])
            else:
                subprocess.Popen(["open", app_path])
        elif system == "Windows":
            if url:
                subprocess.Popen([app_path, url])
            else:
                subprocess.Popen([app_path])
        else:  # Linux
            if url:
                subprocess.Popen([app_path, url])
            else:
                subprocess.Popen([app_path])
        time.sleep(2)  # 等待应用启动
        return {"success": True, "action": "open_app", "app": app_path, "url": url}

    def action_open_url(self, url: str, browser: str = "Google Chrome", **kwargs) -> Dict:
        """在浏览器中打开指定 URL。"""
        system = platform.system()
        if system == "Darwin":
            subprocess.Popen(["open", "-a", browser, url])
        elif system == "Windows":
            subprocess.Popen(["start", url], shell=True)
        else:
            subprocess.Popen(["xdg-open", url])
        time.sleep(2)
        return {"success": True, "action": "open_url", "url": url}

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

    # --- 窗口定位辅助 ---

    @staticmethod
    def _find_window_bounds(window_title: str) -> Optional[Dict[str, int]]:
        """根据窗口标题或进程名查找窗口位置和大小。

        优先使用 Quartz CGWindowListCopyWindowInfo（更可靠），
        匹配策略：先尝试窗口标题匹配，再尝试进程名匹配。
        """
        system = platform.system()
        if system == "Darwin":
            # 方案一：使用 Quartz API（最可靠）
            try:
                from Quartz import (
                    CGWindowListCopyWindowInfo,
                    kCGWindowListOptionOnScreenOnly,
                    kCGWindowListExcludeDesktopElements,
                    kCGNullWindowID,
                )
                windows = CGWindowListCopyWindowInfo(
                    kCGWindowListOptionOnScreenOnly
                    | kCGWindowListExcludeDesktopElements,
                    kCGNullWindowID,
                )
                if windows:
                    best: Optional[Dict[str, int]] = None
                    best_area = 0
                    search = window_title.lower()
                    for win in windows:
                        owner = (win.get("kCGWindowOwnerName") or "").lower()
                        name = (win.get("kCGWindowName") or "").lower()
                        if search not in owner and search not in name:
                            continue
                        bounds = win.get("kCGWindowBounds", {})
                        w = int(bounds.get("Width", 0))
                        h = int(bounds.get("Height", 0))
                        if w < 50 or h < 50:
                            continue
                        area = w * h
                        if area > best_area:
                            best_area = area
                            best = {
                                "x": int(bounds.get("X", 0)),
                                "y": int(bounds.get("Y", 0)),
                                "width": w,
                                "height": h,
                            }
                    if best:
                        return best
            except ImportError:
                pass

            # 方案二：AppleScript 后备（同时搜索窗口标题和进程名）
            script = f'''
            tell application "System Events"
                -- 按窗口标题搜索
                repeat with proc in (every process whose background only is false)
                    repeat with win in (every window of proc)
                        if name of win contains "{window_title}" then
                            set winPos to position of win
                            set winSize to size of win
                            return (item 1 of winPos as text) & "," & (item 2 of winPos as text) & "," & (item 1 of winSize as text) & "," & (item 2 of winSize as text)
                        end if
                    end repeat
                end repeat
                -- 按进程名搜索
                repeat with proc in (every process whose name contains "{window_title}" and background only is false)
                    try
                        set win to window 1 of proc
                        set winPos to position of win
                        set winSize to size of win
                        return (item 1 of winPos as text) & "," & (item 2 of winPos as text) & "," & (item 1 of winSize as text) & "," & (item 2 of winSize as text)
                    end try
                end repeat
            end tell
            '''
            try:
                result = subprocess.run(
                    ["osascript", "-e", script],
                    capture_output=True, text=True, timeout=5
                )
                if result.returncode == 0 and result.stdout.strip():
                    parts = result.stdout.strip().split(",")
                    if len(parts) == 4:
                        return {
                            "x": int(parts[0].strip()),
                            "y": int(parts[1].strip()),
                            "width": int(parts[2].strip()),
                            "height": int(parts[3].strip()),
                        }
            except (subprocess.TimeoutExpired, ValueError):
                pass
        elif system == "Windows":
            # Windows: 使用 pyautogui 或 pygetwindow
            try:
                import pygetwindow as gw
                windows = gw.getWindowsWithTitle(window_title)
                if windows:
                    win = windows[0]
                    return {"x": win.left, "y": win.top, "width": win.width, "height": win.height}
            except ImportError:
                # fallback: 使用 PowerShell
                script = f'''
                Add-Type -AssemblyName System.Windows.Forms
                $windows = [System.Diagnostics.Process]::GetProcesses() | Where-Object {{ $_.MainWindowTitle -like "*{window_title}*" }}
                if ($windows.Count -gt 0) {{
                    Add-Type @"
                    using System;
                    using System.Runtime.InteropServices;
                    public class Win32 {{
                        [DllImport("user32.dll")]
                        public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
                        [StructLayout(LayoutKind.Sequential)]
                        public struct RECT {{ public int Left, Top, Right, Bottom; }}
                    }}
"@
                    $rect = New-Object Win32+RECT
                    [Win32]::GetWindowRect($windows[0].MainWindowHandle, [ref]$rect) | Out-Null
                    "$($rect.Left),$($rect.Top),$($rect.Right - $rect.Left),$($rect.Bottom - $rect.Top)"
                }}
                '''
                try:
                    result = subprocess.run(
                        ["powershell", "-Command", script],
                        capture_output=True, text=True, timeout=5
                    )
                    if result.returncode == 0 and result.stdout.strip():
                        parts = result.stdout.strip().split(",")
                        if len(parts) == 4:
                            return {
                                "x": int(parts[0]),
                                "y": int(parts[1]),
                                "width": int(parts[2]),
                                "height": int(parts[3]),
                            }
                except (subprocess.TimeoutExpired, ValueError):
                    pass
        else:
            # Linux: 使用 xdotool + xwininfo
            try:
                result = subprocess.run(
                    ["xdotool", "search", "--name", window_title],
                    capture_output=True, text=True, timeout=5
                )
                if result.returncode == 0 and result.stdout.strip():
                    win_id = result.stdout.strip().split("\n")[0]
                    info_result = subprocess.run(
                        ["xwininfo", "-id", win_id],
                        capture_output=True, text=True, timeout=5
                    )
                    if info_result.returncode == 0:
                        import re
                        x_match = re.search(r"Absolute upper-left X:\s+(\d+)", info_result.stdout)
                        y_match = re.search(r"Absolute upper-left Y:\s+(\d+)", info_result.stdout)
                        w_match = re.search(r"Width:\s+(\d+)", info_result.stdout)
                        h_match = re.search(r"Height:\s+(\d+)", info_result.stdout)
                        if x_match and y_match and w_match and h_match:
                            return {
                                "x": int(x_match.group(1)),
                                "y": int(y_match.group(1)),
                                "width": int(w_match.group(1)),
                                "height": int(h_match.group(1)),
                            }
            except (subprocess.TimeoutExpired, FileNotFoundError):
                pass
        return None

    def _resolve_relative_position(
        self, window_title: str, rel_x: float, rel_y: float,
        offset_x: int = 0, offset_y: int = 0,
        abs_x: Optional[int] = None, abs_y: Optional[int] = None,
        **kwargs: Any,
    ) -> Dict[str, Any]:
        """将相对坐标（百分比）转换为屏幕绝对坐标。

        如果相对坐标超出 [0,1] 范围且提供了 abs_x/abs_y，直接使用绝对坐标。
        """
        # 检查相对坐标是否合理
        rel_valid = 0 <= rel_x <= 1 and 0 <= rel_y <= 1

        bounds = self._find_window_bounds(window_title)

        if bounds and rel_valid:
            # 正常情况：窗口找到且相对坐标有效
            calc_x = int(bounds["x"] + bounds["width"] * rel_x + offset_x)
            calc_y = int(bounds["y"] + bounds["height"] * rel_y + offset_y)
            return {"abs_x": calc_x, "abs_y": calc_y, "window_bounds": bounds}

        # 后备：使用绝对坐标
        if abs_x is not None and abs_y is not None:
            reason = "相对坐标越界" if not rel_valid else "窗口未找到"
            print(
                f"[actions] ⚠ {reason}，使用绝对坐标后备: "
                f"rel=({rel_x},{rel_y}) abs=({abs_x},{abs_y}) "
                f"win='{window_title}' found={bounds is not None}"
            )
            return {
                "abs_x": abs_x + offset_x,
                "abs_y": abs_y + offset_y,
                "window_bounds": bounds or {"x": 0, "y": 0, "width": 0, "height": 0},
            }

        if bounds is None:
            raise ValueError(f"未找到标题包含 '{window_title}' 的窗口")
        # 窗口找到但 rel 越界且无 abs 后备
        calc_x = int(bounds["x"] + bounds["width"] * rel_x + offset_x)
        calc_y = int(bounds["y"] + bounds["height"] * rel_y + offset_y)
        return {"abs_x": calc_x, "abs_y": calc_y, "window_bounds": bounds}

    # --- 相对坐标操作 ---

    def action_relative_click(
        self, window_title: str, rel_x: float, rel_y: float,
        offset_x: int = 0, offset_y: int = 0, clicks: int = 1, **kwargs
    ) -> Dict:
        """以目标窗口为基准，在相对位置处执行点击。"""
        pos = self._resolve_relative_position(
            window_title, rel_x, rel_y, offset_x, offset_y,
            abs_x=kwargs.get('abs_x'), abs_y=kwargs.get('abs_y'),
        )
        pyautogui.click(pos["abs_x"], pos["abs_y"], clicks=clicks)
        return {
            "success": True, "action": "relative_click",
            "rel": {"x": rel_x, "y": rel_y},
            "abs": {"x": pos["abs_x"], "y": pos["abs_y"]},
            "window": pos["window_bounds"],
        }

    def action_relative_double_click(
        self, window_title: str, rel_x: float, rel_y: float,
        offset_x: int = 0, offset_y: int = 0, **kwargs
    ) -> Dict:
        """以目标窗口为基准，在相对位置处执行双击。"""
        pos = self._resolve_relative_position(
            window_title, rel_x, rel_y, offset_x, offset_y,
            abs_x=kwargs.get('abs_x'), abs_y=kwargs.get('abs_y'),
        )
        pyautogui.doubleClick(pos["abs_x"], pos["abs_y"])
        return {
            "success": True, "action": "relative_double_click",
            "rel": {"x": rel_x, "y": rel_y},
            "abs": {"x": pos["abs_x"], "y": pos["abs_y"]},
            "window": pos["window_bounds"],
        }

    def action_relative_right_click(
        self, window_title: str, rel_x: float, rel_y: float,
        offset_x: int = 0, offset_y: int = 0, **kwargs
    ) -> Dict:
        """以目标窗口为基准，在相对位置处执行右键点击。"""
        pos = self._resolve_relative_position(
            window_title, rel_x, rel_y, offset_x, offset_y,
            abs_x=kwargs.get('abs_x'), abs_y=kwargs.get('abs_y'),
        )
        pyautogui.rightClick(pos["abs_x"], pos["abs_y"])
        return {
            "success": True, "action": "relative_right_click",
            "rel": {"x": rel_x, "y": rel_y},
            "abs": {"x": pos["abs_x"], "y": pos["abs_y"]},
            "window": pos["window_bounds"],
        }

    def action_relative_input(
        self, window_title: str, rel_x: float, rel_y: float,
        text: str, offset_x: int = 0, offset_y: int = 0, **kwargs
    ) -> Dict:
        """以目标窗口为基准，点击相对位置后输入文本。"""
        pos = self._resolve_relative_position(
            window_title, rel_x, rel_y, offset_x, offset_y,
            abs_x=kwargs.get('abs_x'), abs_y=kwargs.get('abs_y'),
        )
        pyautogui.click(pos["abs_x"], pos["abs_y"])
        time.sleep(0.3)
        # 使用与 action_type_text 相同的输入逻辑
        result = self.action_type_text(text)
        return {
            "success": True, "action": "relative_input",
            "rel": {"x": rel_x, "y": rel_y},
            "abs": {"x": pos["abs_x"], "y": pos["abs_y"]},
            "window": pos["window_bounds"],
            "text_length": len(text),
        }


# Global registry
action_registry = ActionRegistry()
