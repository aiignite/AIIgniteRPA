"""录屏事件记录器 — WebSocket + 全局鼠键事件监听。

前端通过 getDisplayMedia 录屏，同时后端监听全局鼠标/键盘事件，
通过 WebSocket 实时推送到前端。录制完成后前端自动将事件流转换为 RPA 节点。
坐标使用 **相对窗口定位**，确保不同分辨率下可复现。

macOS 上优先使用 Quartz (CGEventTap) 原生监听（pynput 在 macOS 15+ 上有兼容问题）。
其他平台回退到 pynput。
"""
import asyncio
import time
import platform
import subprocess
import threading
from typing import Dict, Any, Optional, Callable

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(prefix="/api/recorder", tags=["Recorder"])

_SYSTEM = platform.system()


# ============ 窗口信息获取（带缓存） ============

_win_cache: Dict[str, Any] = {"info": None, "ts": 0.0}
_WIN_CACHE_TTL = 0.15  # 150 ms 缓存

# 最小合理窗口尺寸（低于此值说明窗口信息不可靠）
_MIN_WINDOW_SIZE = 50


def _get_window_info_quartz() -> Optional[Dict[str, Any]]:
    """使用 Quartz CGWindowListCopyWindowInfo 获取前台窗口信息（更可靠）。"""
    try:
        from Quartz import (
            CGWindowListCopyWindowInfo,
            kCGWindowListOptionOnScreenOnly,
            kCGWindowListExcludeDesktopElements,
            kCGNullWindowID,
        )
        # 获取前台进程 PID
        pid_result = subprocess.run(
            ["osascript", "-e",
             'tell application "System Events" to return unix id of '
             '(first application process whose frontmost is true)'],
            capture_output=True, text=True, timeout=1,
        )
        if pid_result.returncode != 0 or not pid_result.stdout.strip():
            return None
        front_pid = int(pid_result.stdout.strip())

        # 通过 Quartz 获取所有可见窗口
        windows = CGWindowListCopyWindowInfo(
            kCGWindowListOptionOnScreenOnly
            | kCGWindowListExcludeDesktopElements,
            kCGNullWindowID,
        )
        if not windows:
            return None

        # 在前台进程中查找最大的合理窗口
        best: Optional[Dict[str, Any]] = None
        best_area = 0
        for win in windows:
            if win.get("kCGWindowOwnerPID") != front_pid:
                continue
            bounds = win.get("kCGWindowBounds", {})
            w = int(bounds.get("Width", 0))
            h = int(bounds.get("Height", 0))
            if w < _MIN_WINDOW_SIZE or h < _MIN_WINDOW_SIZE:
                continue
            area = w * h
            if area > best_area:
                best_area = area
                owner = win.get("kCGWindowOwnerName", "Unknown")
                win_name = win.get("kCGWindowName", "") or owner
                best = {
                    "title": owner,
                    "window_name": win_name,
                    "x": int(bounds.get("X", 0)),
                    "y": int(bounds.get("Y", 0)),
                    "width": w,
                    "height": h,
                }
        return best
    except Exception:
        return None


def _get_window_info_applescript() -> Optional[Dict[str, Any]]:
    """AppleScript 后备方案，同时获取进程名和窗口标题。"""
    try:
        script = (
            'tell application "System Events"\n'
            "    set fp to first application process whose frontmost is true\n"
            "    set procName to name of fp\n"
            "    set winTitle to procName\n"
            "    try\n"
            "        set winTitle to name of window 1 of fp\n"
            "    end try\n"
            "    try\n"
            "        set {wx, wy} to position of window 1 of fp\n"
            "        set {ww, wh} to size of window 1 of fp\n"
            '        return procName & "|" & winTitle & "|" & wx & "|" & wy '
            '& "|" & ww & "|" & wh\n'
            "    on error\n"
            '        return procName & "|" & winTitle & "|0|0|1920|1080"\n'
            "    end try\n"
            "end tell"
        )
        result = subprocess.run(
            ["osascript", "-e", script],
            capture_output=True, text=True, timeout=1,
        )
        parts = result.stdout.strip().split("|")
        if len(parts) == 6:
            w, h = int(parts[4]), int(parts[5])
            return {
                "title": parts[0],
                "window_name": parts[1],
                "x": int(parts[2]),
                "y": int(parts[3]),
                "width": w if w >= _MIN_WINDOW_SIZE else 1920,
                "height": h if h >= _MIN_WINDOW_SIZE else 1080,
            }
    except Exception:
        pass
    return None


def get_active_window_info() -> Dict[str, Any]:
    """获取当前前台窗口的标题和边界信息（带缓存以减少系统调用）。

    返回字段:
        title       — 进程名（如 "Doubao", "Google Chrome"）
        window_name — 窗口标题（如 "Chat", "GitHub - Chrome"）
        x, y        — 窗口左上角屏幕坐标
        width, height — 窗口尺寸
    """
    now = time.time()
    if _win_cache["info"] and (now - _win_cache["ts"]) < _WIN_CACHE_TTL:
        return _win_cache["info"]

    info: Dict[str, Any] = {
        "title": "Unknown", "window_name": "Unknown",
        "x": 0, "y": 0, "width": 1920, "height": 1080,
    }

    if _SYSTEM == "Darwin":
        # 优先使用 Quartz（直接读窗口服务器，最可靠）
        q_info = _get_window_info_quartz()
        if q_info:
            info = q_info
        else:
            # 回退到 AppleScript
            as_info = _get_window_info_applescript()
            if as_info:
                info = as_info

    elif _SYSTEM == "Windows":
        try:
            import ctypes
            from ctypes import wintypes

            user32 = ctypes.windll.user32  # type: ignore[attr-defined]
            hwnd = user32.GetForegroundWindow()
            length = user32.GetWindowTextLengthW(hwnd)
            buf = ctypes.create_unicode_buffer(length + 1)
            user32.GetWindowTextW(hwnd, buf, length + 1)
            rect = wintypes.RECT()
            user32.GetWindowRect(hwnd, ctypes.byref(rect))
            info = {
                "title": buf.value,
                "window_name": buf.value,
                "x": rect.left,
                "y": rect.top,
                "width": rect.right - rect.left,
                "height": rect.bottom - rect.top,
            }
        except Exception:
            pass

    _win_cache["info"] = info
    _win_cache["ts"] = now
    return info


# ============ macOS Quartz 原生事件监听器 ============


def _check_quartz_available() -> bool:
    """检查 Quartz (pyobjc) 是否可用。"""
    try:
        import Quartz  # noqa: F401
        return True
    except ImportError:
        return False


def _check_cgeventtap() -> bool:
    """检查 CGEventTap 是否可以正常创建（即输入监控权限是否正常）。"""
    try:
        from Quartz import (
            CGEventTapCreate, kCGSessionEventTap, kCGHeadInsertEventTap,
            kCGEventTapOptionListenOnly, CGEventMaskBit, kCGEventLeftMouseDown,
            CFMachPortIsValid,
        )
        mask = CGEventMaskBit(kCGEventLeftMouseDown)
        tap = CGEventTapCreate(
            kCGSessionEventTap,
            kCGHeadInsertEventTap,
            kCGEventTapOptionListenOnly,
            mask,
            lambda *a: None,
            None,
        )
        if tap is None:
            return False
        return bool(CFMachPortIsValid(tap))
    except Exception:
        return False


# macOS 键码映射表
_KEYCODE_MAP: Dict[int, str] = {
    0: "a", 1: "s", 2: "d", 3: "f", 4: "h", 5: "g", 6: "z", 7: "x",
    8: "c", 9: "v", 11: "b", 12: "q", 13: "w", 14: "e", 15: "r",
    16: "y", 17: "t", 18: "1", 19: "2", 20: "3", 21: "4", 22: "6",
    23: "5", 24: "=", 25: "9", 26: "7", 27: "-", 28: "8", 29: "0",
    30: "]", 31: "o", 32: "u", 33: "[", 34: "i", 35: "p", 36: "return",
    37: "l", 38: "j", 39: "'", 40: "k", 41: ";", 42: "\\", 43: ",",
    44: "/", 45: "n", 46: "m", 47: ".", 48: "tab", 49: "space",
    50: "`", 51: "backspace", 53: "esc",
    # 修饰键
    54: "cmd_r", 55: "cmd", 56: "shift", 57: "caps_lock",
    58: "alt", 59: "ctrl", 60: "shift_r", 61: "alt_r",
    62: "ctrl_r", 63: "fn",
    # 方向键和功能键
    122: "f1", 120: "f2", 99: "f3", 118: "f4", 96: "f5", 97: "f6",
    98: "f7", 100: "f8", 101: "f9", 109: "f10", 103: "f11", 111: "f12",
    123: "left", 124: "right", 125: "down", 126: "up",
    115: "home", 119: "end", 116: "page_up", 121: "page_down",
    117: "delete",
}

_MODIFIER_KEYCODES = frozenset({54, 55, 56, 57, 58, 59, 60, 61, 62, 63})


class QuartzEventListener:
    """macOS 原生 Quartz CGEventTap 事件监听器。

    直接使用 CGEventTap 捕获全局鼠标和键盘事件，
    绕过 pynput 在 macOS 15+ 上的兼容性问题。
    """

    def __init__(
        self,
        on_mouse_event: Callable[..., Any],
        on_key_event: Callable[..., Any],
    ):
        self._on_mouse = on_mouse_event
        self._on_key = on_key_event
        self._thread: Optional[threading.Thread] = None
        self._running = False
        self._run_loop_ref: Any = None

    def start(self) -> None:
        """启动监听线程。"""
        self._running = True
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()

    def stop(self) -> None:
        """停止监听。"""
        self._running = False
        if self._run_loop_ref:
            try:
                from Quartz import CFRunLoopStop
                CFRunLoopStop(self._run_loop_ref)
            except Exception:
                pass
        if self._thread and self._thread.is_alive():
            self._thread.join(timeout=2)
        self._thread = None

    @property
    def is_alive(self) -> bool:
        return self._thread is not None and self._thread.is_alive()

    def _run(self) -> None:
        """在独立线程中运行 CGEventTap + CFRunLoop。"""
        try:
            from Quartz import (
                CGEventTapCreate,
                CGEventTapEnable,
                kCGSessionEventTap,
                kCGHeadInsertEventTap,
                kCGEventTapOptionListenOnly,
                CGEventMaskBit,
                kCGEventLeftMouseDown,
                kCGEventRightMouseDown,
                kCGEventScrollWheel,
                kCGEventKeyDown,
                kCGEventKeyUp,
                kCGEventFlagsChanged,
                CGEventGetLocation,
                CGEventGetIntegerValueField,
                kCGScrollWheelEventDeltaAxis1,
                kCGScrollWheelEventDeltaAxis2,
                kCGKeyboardEventKeycode,
                CGEventGetFlags,
                kCGEventFlagMaskShift,
                kCGEventFlagMaskControl,
                kCGEventFlagMaskAlternate,
                kCGEventFlagMaskCommand,
            )
            from Quartz import (
                CFMachPortCreateRunLoopSource,
                CFRunLoopAddSource,
                CFRunLoopGetCurrent,
                CFRunLoopRun,
                kCFRunLoopCommonModes,
                kCFAllocatorDefault,
            )
        except ImportError as e:
            print(f"[recorder] Quartz 导入失败: {e}")
            return

        def _callback(proxy: Any, event_type: int, event: Any, refcon: Any) -> Any:
            if not self._running:
                return event
            try:
                loc = CGEventGetLocation(event)
                x, y = int(loc.x), int(loc.y)

                if event_type in (kCGEventLeftMouseDown, kCGEventRightMouseDown):
                    button = "left" if event_type == kCGEventLeftMouseDown else "right"
                    self._on_mouse(
                        "click" if button == "left" else "rightClick",
                        x, y, button,
                    )

                elif event_type == kCGEventScrollWheel:
                    dy = CGEventGetIntegerValueField(
                        event, kCGScrollWheelEventDeltaAxis1,
                    )
                    dx = CGEventGetIntegerValueField(
                        event, kCGScrollWheelEventDeltaAxis2,
                    )
                    self._on_mouse("scroll", x, y, "scroll", dx=int(dx), dy=int(dy))

                elif event_type == kCGEventKeyDown:
                    keycode = CGEventGetIntegerValueField(
                        event, kCGKeyboardEventKeycode,
                    )
                    key_name = _KEYCODE_MAP.get(keycode, f"key_{keycode}")
                    is_mod = keycode in _MODIFIER_KEYCODES
                    self._on_key("key_press", key_name, is_mod)

                elif event_type == kCGEventKeyUp:
                    keycode = CGEventGetIntegerValueField(
                        event, kCGKeyboardEventKeycode,
                    )
                    key_name = _KEYCODE_MAP.get(keycode, f"key_{keycode}")
                    is_mod = keycode in _MODIFIER_KEYCODES
                    if is_mod:
                        self._on_key("key_release", key_name, True)

                elif event_type == kCGEventFlagsChanged:
                    keycode = CGEventGetIntegerValueField(
                        event, kCGKeyboardEventKeycode,
                    )
                    key_name = _KEYCODE_MAP.get(keycode, f"key_{keycode}")
                    flags = CGEventGetFlags(event)
                    is_pressed = False
                    if keycode in (56, 60) and (flags & kCGEventFlagMaskShift):
                        is_pressed = True
                    elif keycode in (59, 62) and (flags & kCGEventFlagMaskControl):
                        is_pressed = True
                    elif keycode in (58, 61) and (flags & kCGEventFlagMaskAlternate):
                        is_pressed = True
                    elif keycode in (54, 55) and (flags & kCGEventFlagMaskCommand):
                        is_pressed = True
                    if is_pressed:
                        self._on_key("key_press", key_name, True)
                    else:
                        self._on_key("key_release", key_name, True)

            except Exception as e:
                print(f"[recorder] Quartz 回调异常: {e}")
            return event

        # 创建事件 tap
        mask = (
            CGEventMaskBit(kCGEventLeftMouseDown)
            | CGEventMaskBit(kCGEventRightMouseDown)
            | CGEventMaskBit(kCGEventScrollWheel)
            | CGEventMaskBit(kCGEventKeyDown)
            | CGEventMaskBit(kCGEventKeyUp)
            | CGEventMaskBit(kCGEventFlagsChanged)
        )

        tap = CGEventTapCreate(
            kCGSessionEventTap,
            kCGHeadInsertEventTap,
            kCGEventTapOptionListenOnly,
            mask,
            _callback,
            None,
        )

        if tap is None:
            print("[recorder] CGEventTap 创建失败 — 缺少输入监控权限")
            return

        source = CFMachPortCreateRunLoopSource(kCFAllocatorDefault, tap, 0)
        run_loop = CFRunLoopGetCurrent()
        self._run_loop_ref = run_loop
        CFRunLoopAddSource(run_loop, source, kCFRunLoopCommonModes)
        CGEventTapEnable(tap, True)

        print("[recorder] Quartz CGEventTap 已启动")
        CFRunLoopRun()
        print("[recorder] Quartz RunLoop 已退出")


# ============ 状态检查 ============


@router.get("/status")
async def recorder_status() -> Dict[str, Any]:
    """检查录制功能是否可用（平台信息、权限检查）"""
    result: Dict[str, Any] = {
        "available": False,
        "platform": _SYSTEM,
        "permissions_ok": False,
    }

    if _SYSTEM == "Darwin":
        if _check_quartz_available():
            result["backend"] = "quartz"
            result["available"] = True
            if _check_cgeventtap():
                result["permissions_ok"] = True
                try:
                    win = get_active_window_info()
                    result["window_info_ok"] = win["title"] != "Unknown"
                except Exception:
                    result["window_info_ok"] = False
            else:
                result["permissions_ok"] = False
                result["error"] = (
                    "macOS 输入监控权限未授予。"
                    "请前往 系统设置 → 隐私与安全性 → 输入监控，"
                    "将终端程序（Terminal/iTerm/VS Code）添加到列表中。"
                )
        else:
            try:
                import pynput  # noqa: F401

                result["backend"] = "pynput"
                result["available"] = True
                result["permissions_ok"] = True
            except ImportError:
                result["error"] = "请安装 pyobjc-framework-Quartz 或 pynput"
    else:
        try:
            import pynput  # noqa: F401

            result["backend"] = "pynput"
            result["available"] = True
            result["permissions_ok"] = True
        except ImportError:
            result["error"] = "pynput 未安装，请执行 pip install pynput"

    return result


# ============ 修饰键集合 ============

_MODIFIERS = frozenset({
    "ctrl", "ctrl_l", "ctrl_r",
    "alt", "alt_l", "alt_r",
    "shift", "shift_l", "shift_r",
    "cmd", "cmd_l", "cmd_r",
})


# ============ WebSocket 录制端点 ============


@router.websocket("/ws")
async def recorder_ws(websocket: WebSocket) -> None:
    """WebSocket 端点：接收 start/stop 命令，实时推送鼠键事件。"""
    await websocket.accept()

    queue: asyncio.Queue[Dict[str, Any]] = asyncio.Queue()
    loop = asyncio.get_running_loop()
    stop_flag = threading.Event()
    start_time = 0.0
    event_count = 0
    quartz_listener: Optional[QuartzEventListener] = None
    mouse_listener: Any = None
    key_listener: Any = None

    # ---- 工具 ----
    def _ts() -> float:
        return round(time.time() - start_time, 3)

    def _rel(x: int, y: int, win: Dict[str, Any]) -> tuple[float, float]:
        w = max(win["width"], 1)
        h = max(win["height"], 1)
        rx = round((x - win["x"]) / w, 4)
        ry = round((y - win["y"]) / h, 4)
        # 验证相对坐标在合理范围 [0, 1]，超出说明窗口信息不准确
        if not (0 <= rx <= 1 and 0 <= ry <= 1):
            print(
                f"[recorder] ⚠ 相对坐标越界: rel=({rx},{ry}) "
                f"abs=({x},{y}) win=({win['x']},{win['y']},{w}×{h}) "
                f"title={win.get('title','')}  — 强制刷新窗口信息"
            )
            # 清除缓存并重新获取
            _win_cache["info"] = None
            _win_cache["ts"] = 0.0
            win2 = get_active_window_info()
            w2 = max(win2["width"], 1)
            h2 = max(win2["height"], 1)
            rx2 = round((x - win2["x"]) / w2, 4)
            ry2 = round((y - win2["y"]) / h2, 4)
            if 0 <= rx2 <= 1 and 0 <= ry2 <= 1:
                return rx2, ry2
            # 仍然越界，返回原始值（前端会存储 abs 坐标作为后备）
            print(
                f"[recorder] ⚠ 重试后仍越界: rel=({rx2},{ry2}) "
                f"win2=({win2['x']},{win2['y']},{w2}×{h2})"
            )
        return rx, ry

    # ---- 通用事件回调 ----
    def on_mouse_event(
        event_type: str, x: int, y: int, button: str, **kwargs: Any
    ) -> None:
        nonlocal event_count
        if stop_flag.is_set():
            return
        event_count += 1
        win = get_active_window_info()
        rx, ry = _rel(x, y, win)
        # 同时存储进程名（title）和窗口标题（window_name）
        win_title = win.get("title", "Unknown")
        win_name = win.get("window_name", win_title)

        if event_type in ("click", "rightClick"):
            evt: Dict[str, Any] = {
                "type": event_type,
                "timestamp": _ts(),
                "abs_x": x,
                "abs_y": y,
                "rel_x": rx,
                "rel_y": ry,
                "button": button,
                "window_title": win_title,
                "window_name": win_name,
                "window_x": win["x"],
                "window_y": win["y"],
                "window_w": win["width"],
                "window_h": win["height"],
            }
        elif event_type == "scroll":
            evt = {
                "type": "scroll",
                "timestamp": _ts(),
                "abs_x": x,
                "abs_y": y,
                "rel_x": rx,
                "rel_y": ry,
                "dx": kwargs.get("dx", 0),
                "dy": kwargs.get("dy", 0),
                "window_title": win_title,
                "window_name": win_name,
            }
        else:
            return

        if event_count <= 3:
            print(
                f"[recorder] 事件 #{event_count}: "
                f"{event_type} at ({x},{y}) rel=({rx},{ry}) "
                f"win={win_title}/{win_name} "
                f"bounds=({win['x']},{win['y']},{win['width']}×{win['height']})"
            )
        loop.call_soon_threadsafe(queue.put_nowait, evt)

    def on_key_event(event_type: str, key_name: str, is_modifier: bool) -> None:
        nonlocal event_count
        if stop_flag.is_set():
            return
        event_count += 1

        if event_count <= 3:
            print(f"[recorder] 事件 #{event_count}: {event_type} key='{key_name}'")

        # Escape 键触发停止信号
        if event_type == "key_press" and key_name == "esc":
            evt: Dict[str, Any] = {"type": "stop_signal", "timestamp": _ts()}
            loop.call_soon_threadsafe(queue.put_nowait, evt)
            return

        evt = {
            "type": event_type,
            "timestamp": _ts(),
            "key": key_name,
            "is_modifier": is_modifier or key_name in _MODIFIERS,
        }
        loop.call_soon_threadsafe(queue.put_nowait, evt)

    # ---- pynput 适配器（非 macOS 平台回退用） ----
    def _pynput_on_click(x: int, y: int, button: Any, pressed: bool) -> None:
        if not pressed:
            return
        btn_str = str(button)
        if "right" in btn_str:
            on_mouse_event("rightClick", x, y, "right")
        elif "left" in btn_str:
            on_mouse_event("click", x, y, "left")

    def _pynput_on_scroll(x: int, y: int, dx: int, dy: int) -> None:
        on_mouse_event("scroll", x, y, "scroll", dx=dx, dy=dy)

    def _pynput_key_name(key: Any) -> str:
        try:
            if hasattr(key, "char") and key.char:
                return str(key.char)
        except AttributeError:
            pass
        return str(key).replace("Key.", "")

    def _pynput_on_key_press(key: Any) -> None:
        name = _pynput_key_name(key)
        on_key_event("key_press", name, name in _MODIFIERS)

    def _pynput_on_key_release(key: Any) -> None:
        name = _pynput_key_name(key)
        if name in _MODIFIERS:
            on_key_event("key_release", name, True)

    # ---- 启停监听器 ----
    def _start() -> None:
        nonlocal quartz_listener, mouse_listener, key_listener
        nonlocal start_time, event_count

        start_time = time.time()
        event_count = 0
        stop_flag.clear()

        # macOS: 优先使用 Quartz CGEventTap
        if _SYSTEM == "Darwin" and _check_quartz_available():
            print("[recorder] 使用 Quartz CGEventTap 监听器")
            quartz_listener = QuartzEventListener(
                on_mouse_event=on_mouse_event,
                on_key_event=on_key_event,
            )
            quartz_listener.start()
            time.sleep(0.3)
            if quartz_listener.is_alive:
                print("[recorder] Quartz 监听器已启动 ✓")
                return
            else:
                print("[recorder] Quartz 启动失败，回退到 pynput")
                quartz_listener = None

        # 回退: pynput
        print(f"[recorder] 使用 pynput 监听器 (平台: {_SYSTEM})")
        try:
            from pynput import mouse, keyboard

            mouse_listener = mouse.Listener(
                on_click=_pynput_on_click,
                on_scroll=_pynput_on_scroll,
            )
            key_listener = keyboard.Listener(
                on_press=_pynput_on_key_press,
                on_release=_pynput_on_key_release,
            )
            mouse_listener.start()
            key_listener.start()
            print(
                f"[recorder] pynput 已启动 "
                f"(mouse={mouse_listener.is_alive()}, "
                f"kb={key_listener.is_alive()})"
            )
        except Exception as e:
            print(f"[recorder] pynput 启动失败: {e}")
            loop.call_soon_threadsafe(
                queue.put_nowait,
                {
                    "type": "error",
                    "message": f"事件监听启动失败: {e}",
                    "hint": "请检查系统权限设置",
                },
            )

    def _stop() -> None:
        nonlocal quartz_listener, mouse_listener, key_listener
        stop_flag.set()
        print(f"[recorder] 停止录制，共捕获 {event_count} 个事件")

        if quartz_listener:
            try:
                quartz_listener.stop()
            except Exception:
                pass
            quartz_listener = None

        if mouse_listener:
            try:
                mouse_listener.stop()
            except Exception:
                pass
            mouse_listener = None

        if key_listener:
            try:
                key_listener.stop()
            except Exception:
                pass
            key_listener = None

    # ---- 并发任务 ----
    async def _send_events() -> None:
        """从队列读取事件 → 发送到客户端"""
        while not stop_flag.is_set():
            try:
                evt = await asyncio.wait_for(queue.get(), timeout=0.3)
                await websocket.send_json(evt)
            except asyncio.TimeoutError:
                continue
            except Exception:
                break

    async def _recv_commands() -> None:
        """接收客户端 start/stop 指令"""
        try:
            while True:
                data = await websocket.receive_json()
                action = data.get("action")
                if action == "start":
                    _start()
                    await websocket.send_json(
                        {"type": "status", "status": "recording"}
                    )
                elif action == "stop":
                    _stop()
                    try:
                        await websocket.send_json(
                            {"type": "status", "status": "stopped"}
                        )
                    except Exception:
                        pass
                    break
        except (WebSocketDisconnect, Exception):
            _stop()

    try:
        send_task = asyncio.create_task(_send_events())
        recv_task = asyncio.create_task(_recv_commands())
        done, pending = await asyncio.wait(
            {send_task, recv_task},
            return_when=asyncio.FIRST_COMPLETED,
        )
        for t in pending:
            t.cancel()
    finally:
        _stop()