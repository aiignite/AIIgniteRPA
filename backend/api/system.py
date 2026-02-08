"""系统工具 API - 提供运行环境信息，如已安装应用列表。"""
import os
import platform
import subprocess
from typing import List

from fastapi import APIRouter

router = APIRouter(prefix="/api/system", tags=["system"])


def _list_macos_apps() -> List[dict]:
    """列出 macOS /Applications 下的 .app 应用。"""
    apps: List[dict] = []
    app_dirs = ["/Applications", os.path.expanduser("~/Applications")]
    for base in app_dirs:
        if not os.path.isdir(base):
            continue
        for entry in sorted(os.listdir(base)):
            if entry.endswith(".app"):
                full_path = os.path.join(base, entry)
                name = entry.replace(".app", "")
                apps.append({"name": name, "path": full_path})
    return apps


def _list_linux_apps() -> List[dict]:
    """列出 Linux 可执行程序（来自 .desktop 文件）。"""
    apps: List[dict] = []
    desktop_dirs = [
        "/usr/share/applications",
        os.path.expanduser("~/.local/share/applications"),
    ]
    for base in desktop_dirs:
        if not os.path.isdir(base):
            continue
        for entry in sorted(os.listdir(base)):
            if entry.endswith(".desktop"):
                filepath = os.path.join(base, entry)
                name = entry.replace(".desktop", "")
                exec_cmd = ""
                try:
                    with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
                        for line in f:
                            if line.startswith("Name="):
                                name = line.split("=", 1)[1].strip()
                            elif line.startswith("Exec="):
                                exec_cmd = line.split("=", 1)[1].strip().split()[0]
                except OSError:
                    pass
                if exec_cmd:
                    apps.append({"name": name, "path": exec_cmd})
    return apps


def _list_windows_apps() -> List[dict]:
    """列出 Windows 常见程序路径。"""
    apps: List[dict] = []
    search_dirs = [
        os.environ.get("ProgramFiles", r"C:\Program Files"),
        os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"),
    ]
    for base in search_dirs:
        if not base or not os.path.isdir(base):
            continue
        for entry in sorted(os.listdir(base)):
            full = os.path.join(base, entry)
            if os.path.isdir(full):
                # 查找目录下的 .exe
                for f in os.listdir(full):
                    if f.lower().endswith(".exe"):
                        apps.append({"name": entry, "path": os.path.join(full, f)})
                        break
    return apps


@router.get("/applications")
def list_installed_applications():
    """获取当前操作系统已安装的应用列表。"""
    system = platform.system()
    if system == "Darwin":
        apps = _list_macos_apps()
    elif system == "Linux":
        apps = _list_linux_apps()
    elif system == "Windows":
        apps = _list_windows_apps()
    else:
        apps = []

    return {"platform": system, "applications": apps}
