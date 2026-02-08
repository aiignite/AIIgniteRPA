"""Screen capture and image recognition API routes."""
import os
import base64
from io import BytesIO
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import Optional
from uuid import UUID
from PIL import Image

from database import get_db
from models.element import UIElement
from models.user import User
from auth import get_optional_user
from schemas.element import (
    ElementCreate, ElementUpdate, ElementResponse,
    ScreenCaptureRequest, ImageMatchRequest
)
from engine.image_recognition import image_recognition
from config import settings
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/screen", tags=["screen"])


class ElementPartialUpdate(BaseModel):
    """UI 元素局部更新模型"""
    name: Optional[str] = None
    element_type: Optional[str] = None
    description: Optional[str] = None
    match_threshold: Optional[float] = None


@router.post("/capture")
def capture_screen():
    """Capture full screen and return as base64."""
    try:
        filepath = image_recognition.capture_full_screen()
        
        with open(filepath, "rb") as f:
            img_data = base64.b64encode(f.read()).decode()
        
        return {
            "success": True,
            "image": img_data,
            "path": filepath,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Screen capture failed: {str(e)}")


@router.post("/capture-region")
def capture_region(request: ScreenCaptureRequest, db: Session = Depends(get_db), current_user: Optional[User] = Depends(get_optional_user)):
    """Capture a screen region and save as UI element."""
    try:
        full_path, template_path = image_recognition.capture_region(
            request.x, request.y, request.width, request.height
        )
        
        # Create UI element record
        element = UIElement(
            name=request.element_name,
            element_type=request.element_type,
            workflow_id=request.workflow_id,
            screenshot_path=full_path,
            template_path=template_path,
            x=request.x,
            y=request.y,
            width=request.width,
            height=request.height,
            user_id=current_user.id if current_user else None,
        )
        db.add(element)
        db.commit()
        db.refresh(element)
        
        # Read template as base64
        with open(template_path, "rb") as f:
            template_data = base64.b64encode(f.read()).decode()
        
        return {
            "success": True,
            "element_id": str(element.id),
            "template_image": template_data,
            "template_path": template_path,
            "screenshot_path": full_path,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Region capture failed: {str(e)}")


@router.post("/find-element")
def find_element(request: ImageMatchRequest, db: Session = Depends(get_db)):
    """Find a UI element on screen using template matching."""
    template_path = request.template_path
    
    if request.template_id:
        element = db.query(UIElement).filter(UIElement.id == request.template_id).first()
        if not element:
            raise HTTPException(status_code=404, detail="Element not found")
        template_path = element.template_path
    
    if not template_path:
        raise HTTPException(status_code=400, detail="No template specified")
    
    region = request.region
    match = image_recognition.find_element(template_path, request.threshold, region)
    
    if match:
        return {"success": True, "match": match}
    else:
        return {"success": False, "message": "Element not found on screen"}


@router.post("/find-all")
def find_all_elements(request: ImageMatchRequest, db: Session = Depends(get_db)):
    """Find all occurrences of a UI element on screen."""
    template_path = request.template_path
    
    if request.template_id:
        element = db.query(UIElement).filter(UIElement.id == request.template_id).first()
        if not element:
            raise HTTPException(status_code=404, detail="Element not found")
        template_path = element.template_path
    
    if not template_path:
        raise HTTPException(status_code=400, detail="No template specified")
    
    matches = image_recognition.find_all_elements(template_path, request.threshold, request.region)
    return {"success": True, "matches": matches, "count": len(matches)}


@router.get("/elements")
def list_elements(
    workflow_id: Optional[UUID] = None,
    element_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user)
):
    """List captured UI elements."""
    query = db.query(UIElement)
    # 权限过滤: admin 看所有，普通用户只看自己的
    if current_user and not current_user.is_admin:
        query = query.filter(UIElement.user_id == current_user.id)
    if workflow_id:
        query = query.filter(UIElement.workflow_id == workflow_id)
    if element_type:
        query = query.filter(UIElement.element_type == element_type)
    
    elements = query.order_by(UIElement.created_at.desc()).all()
    
    result = []
    for el in elements:
        # 优先从 image_data 列获取缩略图，兼容旧的 template_path
        thumbnail = el.image_data
        if not thumbnail and el.template_path and os.path.exists(el.template_path):
            try:
                with open(el.template_path, "rb") as f:
                    thumbnail = base64.b64encode(f.read()).decode()
            except (IOError, OSError):
                thumbnail = None
        item = {
            "id": str(el.id),
            "name": el.name,
            "element_type": el.element_type,
            "description": el.description or "",
            "workflow_id": str(el.workflow_id) if el.workflow_id else None,
            "x": el.x,
            "y": el.y,
            "width": el.width,
            "height": el.height,
            "match_threshold": el.match_threshold,
            "created_at": el.created_at.isoformat(),
            "has_template": thumbnail is not None,
            "thumbnail": thumbnail,
        }
        result.append(item)
    
    return result


@router.get("/elements/{element_id}")
def get_element(element_id: UUID, db: Session = Depends(get_db)):
    """Get a specific UI element."""
    element = db.query(UIElement).filter(UIElement.id == element_id).first()
    if not element:
        raise HTTPException(status_code=404, detail="Element not found")
    
    result = ElementResponse.model_validate(element)
    return result


@router.delete("/elements/{element_id}")
def delete_element(element_id: UUID, db: Session = Depends(get_db)):
    """Delete a UI element."""
    element = db.query(UIElement).filter(UIElement.id == element_id).first()
    if not element:
        raise HTTPException(status_code=404, detail="Element not found")
    
    # 清理旧的文件（兼容）
    for path in [element.screenshot_path, element.template_path]:
        if path and os.path.exists(path):
            try:
                os.remove(path)
            except OSError:
                pass
    
    db.delete(element)
    db.commit()
    return {"message": "Element deleted"}


@router.put("/elements/{element_id}")
def update_element(element_id: UUID, data: ElementPartialUpdate, db: Session = Depends(get_db)):
    """Update a UI element (name, element_type)."""
    element = db.query(UIElement).filter(UIElement.id == element_id).first()
    if not element:
        raise HTTPException(status_code=404, detail="Element not found")
    
    update_fields = data.model_dump(exclude_unset=True)
    for key, value in update_fields.items():
        setattr(element, key, value)
    
    db.commit()
    db.refresh(element)
    
    # 返回包含 image_data 的结果
    thumbnail = element.image_data
    if not thumbnail and element.template_path and os.path.exists(element.template_path):
        try:
            with open(element.template_path, "rb") as f:
                thumbnail = base64.b64encode(f.read()).decode()
        except (IOError, OSError):
            thumbnail = None
    return {
        "id": str(element.id),
        "name": element.name,
        "element_type": element.element_type,
        "description": element.description or "",
        "workflow_id": str(element.workflow_id) if element.workflow_id else None,
        "thumbnail": thumbnail,
    }


@router.post("/save-cropped")
def save_cropped_element(
    data: dict,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user)
):
    """从前端裁剪的 base64 图片保存为元素。"""
    import uuid as uuid_mod
    
    b64_data = data.get("image_data", "")
    name = data.get("name", "未命名元素")
    element_type = data.get("element_type", "custom")
    x = data.get("x", 0)
    y = data.get("y", 0)
    width = data.get("width", 0)
    height = data.get("height", 0)
    
    if not b64_data:
        raise HTTPException(status_code=400, detail="No image data provided")
    
    # 去掉 data:image/png;base64, 前缀
    if "," in b64_data:
        b64_data = b64_data.split(",", 1)[1]
    
    # 获取 workflow_id
    workflow_id = data.get("workflow_id", None)
    
    element = UIElement(
        name=name,
        element_type=element_type,
        image_data=b64_data,  # 直接存储 base64 到数据库
        x=x,
        y=y,
        width=width,
        height=height,
        user_id=current_user.id if current_user else None,
        workflow_id=workflow_id,
    )
    db.add(element)
    db.commit()
    db.refresh(element)
    
    return {
        "success": True,
        "element_id": str(element.id),
        "name": name,
        "element_type": element_type,
    }


@router.post("/upload-template")
async def upload_template(
    file: UploadFile = File(...),
    name: str = "Uploaded Element",
    element_type: str = "custom",
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user)
):
    """Upload an image file as a template for matching."""
    
    content = await file.read()
    
    # 获取图片尺寸
    img = Image.open(BytesIO(content))
    width, height = img.size
    
    # Base64 编码存入数据库
    b64_data = base64.b64encode(content).decode()
    
    # 创建元素
    element = UIElement(
        name=name,
        element_type=element_type,
        image_data=b64_data,
        width=width,
        height=height,
        user_id=current_user.id if current_user else None,
    )
    db.add(element)
    db.commit()
    db.refresh(element)
    
    return {
        "success": True,
        "element_id": str(element.id),
        "width": width,
        "height": height,
    }


@router.get("/image/{filename}")
def serve_image(filename: str):
    """Serve a saved image file."""
    for directory in [settings.SCREENSHOTS_DIR, settings.TEMPLATES_DIR]:
        filepath = os.path.join(directory, filename)
        if os.path.exists(filepath):
            return FileResponse(filepath)
    
    raise HTTPException(status_code=404, detail="Image not found")
