from __future__ import annotations

import base64
import logging

import numpy as np
import cv2

logger = logging.getLogger(__name__)

try:
    import torch
    import torch.nn as nn
    TORCH_AVAILABLE = True
except ImportError:
    torch = None
    TORCH_AVAILABLE = False

    class _Module:
        pass

    class _NN:
        Module = _Module

    nn = _NN()

class YOLOActivationsHook:
    """
    PyTorch forward hook to capture internal activations of a target layer.
    """
    def __init__(self, target_module: nn.Module):
        self.activations = None
        self.hook = target_module.register_forward_hook(self.hook_fn)
        
    def hook_fn(self, module, input, output):
        if isinstance(output, tuple):
            self.activations = output[0].detach()
        else:
            self.activations = output.detach()
            
    def remove(self):
        self.hook.remove()

def find_yolo_target_layer(model) -> nn.Module:
    """
    Robustly traverses a PyTorch model to locate a deep convolutional or neck layer
    suitable for feature map extraction.
    """
    if not TORCH_AVAILABLE:
        logger.warning("PyTorch is not installed. Real XAI layers are unavailable.")
        return None

    # Try to hook into layer 22 (neck output in YOLOv11/v8)
    for name, module in model.model.named_modules():
        if "model.22" in name:
            logger.info(f"XAI: Hooking into Neck layer: {name}")
            return module
            
    # Try to hook into layer 10 (SPPF in YOLOv11/v8)
    for name, module in model.model.named_modules():
        if "model.10" in name:
            logger.info(f"XAI: Hooking into SPPF layer: {name}")
            return module

    # Fallback to the last Convolutional layer
    for name, module in reversed(list(model.model.named_modules())):
        if isinstance(module, nn.Conv2d):
            logger.info(f"XAI: Hooking into last Conv2d layer: {name}")
            return module
            
    return None

def compute_eigencam_map(activations: torch.Tensor) -> np.ndarray:
    """
    Computes EigenCAM normalized 2D map from activation maps using PCA (SVD).
    """
    if not TORCH_AVAILABLE:
        raise RuntimeError("PyTorch is required to compute real EigenCAM maps.")

    # activations shape: (1, C, H, W)
    act = activations[0].cpu()
    C, H, W = act.shape
    
    # Flatten spatial dims to (C, H*W)
    act_flat = act.reshape(C, -1)
    
    # Center activations
    act_centered = act_flat - act_flat.mean(dim=1, keepdim=True)
    
    try:
        # Run PCA using Singular Value Decomposition (SVD) on centered activations
        # Transpose to shape (H*W, C) to apply SVD along channel components
        U, S, V = torch.pca_lowrank(act_centered.T, q=1)
        projection = U[:, 0].reshape(H, W)
        projection = projection.numpy()
    except Exception as e:
        logger.warning(f"SVD failed: {e}. Falling back to activation mean.")
        projection = act.mean(dim=0).numpy()
        
    # Normalize projection to [0.0, 1.0]
    p_min = projection.min()
    p_max = projection.max()
    if p_max > p_min:
        projection = (projection - p_min) / (p_max - p_min)
    else:
        projection = np.zeros_like(projection)
        
    return projection

def apply_colormap_on_image(gray_img: np.ndarray, heatmap_color: np.ndarray, alpha: float = 0.5) -> np.ndarray:
    """
    Overlays a color heatmap on top of a grayscale image.
    """
    if len(gray_img.shape) == 2:
        # Convert gray image to BGR
        base_img = cv2.cvtColor(gray_img, cv2.COLOR_GRAY2BGR)
    else:
        base_img = gray_img.copy()
        
    # Resize heatmap to match base image dimensions
    heatmap_resized = cv2.resize(heatmap_color, (base_img.shape[1], base_img.shape[0]))
    
    # Blend images
    blended = cv2.addWeighted(base_img, 1.0 - alpha, heatmap_resized, alpha, 0)
    return blended

def encode_img_to_base64(bgr_image: np.ndarray) -> str:
    """
    Converts a BGR OpenCV image into a Base64 PNG data URL.
    """
    _, encoded = cv2.imencode('.png', bgr_image)
    b64_str = base64.b64encode(encoded).decode('utf-8')
    return f"data:image/png;base64,{b64_str}"

def generate_simulated_heatmap(width: int, height: int, detections: list, class_id_filter: int = None) -> np.ndarray:
    """
    Generates an anatomically structured simulated heatmap using 2D Gaussians
    aligned with the bounding boxes of detections.
    """
    mask = np.zeros((height, width), dtype=np.float32)
    has_matches = False
    
    for det in detections:
        # Handle both dict and Pydantic models
        if isinstance(det, dict):
            cid = det.get("class_id")
            box = det.get("box_pixels")
            conf = det.get("confidence", 0.9)
        else:
            cid = det.class_id
            box = det.box_pixels
            conf = det.confidence
            
        if class_id_filter is not None and cid != class_id_filter:
            continue
            
        has_matches = True
        
        # Extract pixel coordinates
        if hasattr(box, "x_min"):
            x_min, y_min = int(box.x_min), int(box.y_min)
            x_max, y_max = int(box.x_max), int(box.y_max)
        else:
            x_min, y_min = int(box["x_min"]), int(box["y_min"])
            x_max, y_max = int(box["x_max"]), int(box["y_max"])
            
        cx = (x_min + x_max) // 2
        cy = (y_min + y_max) // 2
        bw = x_max - x_min
        bh = y_max - y_min
        
        # Draw soft center ellipse on mask
        cv2.ellipse(
            mask,
            (cx, cy),
            (max(6, int(bw * 0.45)), max(6, int(bh * 0.45))),
            0, 0, 360,
            float(conf),
            -1
        )
        
    if not has_matches:
        # Return empty black image if no matching detections
        return np.zeros((height, width, 3), dtype=np.uint8)
        
    # Apply standard Gaussian blur to create hot spots
    ksize = int(width * 0.15) | 1 # Must be odd
    blurred = cv2.GaussianBlur(mask, (ksize, ksize), 0)
    
    # Min-max scaling
    b_max = blurred.max()
    if b_max > 0:
        blurred = blurred / b_max
    else:
        blurred = np.zeros_like(blurred)
        
    # Apply colormap
    heatmap_gray = (blurred * 255).astype(np.uint8)
    heatmap_color = cv2.applyColorMap(heatmap_gray, cv2.COLORMAP_JET)
    
    return heatmap_color

def get_class_attention_heatmap(eigencam_raw: np.ndarray, detections: list, class_id_filter: int, width: int, height: int) -> np.ndarray:
    """
    Computes a class-specific attention map (Grad-CAM++ proxy) by multiplying
    the raw spatial feature activations (EigenCAM) with spatial box boundaries of the class.
    """
    # Create mask based on target class boxes
    mask = np.zeros((height, width), dtype=np.float32)
    has_class_detections = False
    
    for det in detections:
        # Handle dict or Pydantic
        if isinstance(det, dict):
            cid = det.get("class_id")
            box = det.get("box_pixels")
            conf = det.get("confidence", 0.9)
        else:
            cid = det.class_id
            box = det.box_pixels
            conf = det.confidence
            
        if cid != class_id_filter:
            continue
            
        has_class_detections = True
        
        if hasattr(box, "x_min"):
            x_min, y_min = int(box.x_min), int(box.y_min)
            x_max, y_max = int(box.x_max), int(box.y_max)
        else:
            x_min, y_min = int(box["x_min"]), int(box["y_min"])
            x_max, y_max = int(box["x_max"]), int(box["y_max"])
            
        cx = (x_min + x_max) // 2
        cy = (y_min + y_max) // 2
        bw = x_max - x_min
        bh = y_max - y_min
        
        # Soft spatial prior
        cv2.ellipse(
            mask,
            (cx, cy),
            (max(6, int(bw * 0.55)), max(6, int(bh * 0.55))),
            0, 0, 360,
            float(conf),
            -1
        )
        
    if not has_class_detections:
        return np.zeros((height, width, 3), dtype=np.uint8)
        
    # Blur spatial mask
    ksize = int(width * 0.12) | 1
    mask_blurred = cv2.GaussianBlur(mask, (ksize, ksize), 0)
    
    # Normalize
    m_max = mask_blurred.max()
    if m_max > 0:
        mask_blurred /= m_max
        
    # Resize EigenCAM map
    eigencam_resized = cv2.resize(eigencam_raw, (width, height), interpolation=cv2.INTER_LINEAR)
    
    # Pointwise multiplication
    combined = eigencam_resized * mask_blurred
    
    # Normalize combined map
    c_max = combined.max()
    if c_max > 0:
        combined /= c_max
    else:
        combined = np.zeros_like(combined)
        
    # Convert to colored heatmap
    heatmap_gray = (combined * 255).astype(np.uint8)
    heatmap_color = cv2.applyColorMap(heatmap_gray, cv2.COLORMAP_JET)
    
    return heatmap_color
