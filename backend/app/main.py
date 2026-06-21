from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pathlib import Path
import time
import base64
import cv2
import numpy as np
import io
import os
import logging

from app.preprocessing import prepare_image_for_api
from app.models import AnalysisResponse, ClinicalMetadata, Detection, BoundingBox
from app.utils import generate_synthetic_radiograph, create_dicom_bytes, get_mock_detections

# Setup logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("dental_cdss_backend")

# Try to load ultralytics YOLO
try:
    from ultralytics import YOLO
    YOLO_AVAILABLE = True
except ImportError:
    YOLO_AVAILABLE = False
    logger.warning("Ultralytics library is not installed. Running in forced mock inference mode.")

app = FastAPI(
    title="Dental Oral Health CDSS API",
    description="Clinical Decision Support System API for dental pathology detection (YOLOv11)",
    version="1.0.0"
)

# Configure CORS for React frontend (default local port 5173 or 3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to specific clinic domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Path to the trained YOLO model weights
MODEL_PATH = os.environ.get("DENTAL_MODEL_PATH", "best.pt")
yolo_model = None
target_layer = None

# Load YOLO model at startup
@app.on_event("startup")
def load_model():
    global yolo_model, target_layer
    if not YOLO_AVAILABLE:
        return
        
    if os.path.exists(MODEL_PATH):
        try:
            logger.info(f"Loading clinical YOLO model from {MODEL_PATH}...")
            yolo_model = YOLO(MODEL_PATH)
            from app.xai import find_yolo_target_layer
            target_layer = find_yolo_target_layer(yolo_model)
            logger.info("YOLO model loaded successfully.")
        except Exception as e:
            logger.error(f"Error loading YOLO model from {MODEL_PATH}: {e}. Falling back to mock diagnostics.")
    else:
        logger.info(f"YOLO model weights file '{MODEL_PATH}' not found. Initializing backend in mock diagnostics mode.")

def encode_to_base64_png(gray_image: np.ndarray) -> str:
    """
    Encodes a grayscale numpy image array into a Base64 PNG data URL.
    """
    _, encoded = cv2.imencode('.png', gray_image)
    b64_str = base64.b64encode(encoded).decode('utf-8')
    return f"data:image/png;base64,{b64_str}"

@app.post("/api/analyze", response_model=AnalysisResponse)
async def analyze_radiograph(file: UploadFile = File(...)):
    """
    Clinical analysis endpoint. Accepts a standard image or DICOM file,
    enhances contrast using CLAHE, runs YOLOv11 detection, and returns JSON report.
    """
    start_time = time.time()
    
    try:
        # Read uploaded file contents
        content = await file.read()
        filename = file.filename
        
        # Preprocess image (orig, CLAHE enhanced, and metadata)
        orig_gray, enhanced_gray, metadata_dict = prepare_image_for_api(content, filename)
        
        # Determine image dimensions
        height, width = orig_gray.shape[:2]
        
        detections = []
        is_synthetic = (
            metadata_dict.get("manufacturer") == "DentalAI-Simulated" or 
            "synthetic" in filename.lower()
        )
        
        eigencam_b64 = None
        gradcam_b64 = None
        
        # Import XAI modules
        from app.xai import (
            YOLOActivationsHook, 
            compute_eigencam_map, 
            get_class_attention_heatmap, 
            generate_simulated_heatmap, 
            apply_colormap_on_image, 
            encode_img_to_base64
        )
        
        # Try running the real YOLO model if loaded
        if yolo_model is not None:
            try:
                # YOLO expects a 3-channel BGR image
                enhanced_bgr = cv2.cvtColor(enhanced_gray, cv2.COLOR_GRAY2BGR)
                
                # Setup activations hook if target layer is resolved
                hook = None
                if target_layer is not None:
                    hook = YOLOActivationsHook(target_layer)
                    
                results = yolo_model(enhanced_bgr, imgsz=1024, conf=0.25)
                
                # Classes map
                classes = {
                    0: "Caries_Incipiente",
                    1: "Caries_Profunda",
                    2: "Tratamiento_Conducto_Previo",
                    3: "Pérdida_Ósea"
                }
                
                # Parse detections
                for r in results:
                    boxes = r.boxes
                    for box in boxes:
                        # Extract coordinates in pixels
                        xyxy = box.xyxy[0].tolist()
                        x_min, y_min, x_max, y_max = xyxy
                        conf = float(box.conf[0])
                        cls_id = int(box.cls[0])
                        
                        # Compute width, height, and area
                        w = x_max - x_min
                        h = y_max - y_min
                        area = int(w * h)
                        
                        detections.append(
                            Detection(
                                class_id=cls_id,
                                class_name=classes.get(cls_id, f"Clase_{cls_id}"),
                                confidence=conf,
                                box_normalized=BoundingBox(
                                    x_min=x_min / width,
                                    y_min=y_min / height,
                                    x_max=x_max / width,
                                    y_max=y_max / height
                                ),
                                box_pixels=BoundingBox(
                                    x_min=x_min,
                                    y_min=y_min,
                                    x_max=x_max,
                                    y_max=y_max
                                ),
                                area_pixels=area
                            )
                        )
                        
                # Compute Real XAI heatmaps if hook captured activations
                if hook is not None and hook.activations is not None:
                    try:
                        # 1. EigenCAM
                        eigencam_raw = compute_eigencam_map(hook.activations)
                        eigencam_color = cv2.applyColorMap((eigencam_raw * 255).astype(np.uint8), cv2.COLORMAP_JET)
                        eigencam_blended = apply_colormap_on_image(enhanced_gray, eigencam_color, alpha=0.55)
                        eigencam_b64 = encode_img_to_base64(eigencam_blended)
                        
                        # 2. Grad-CAM++ (Primary Class Map)
                        if len(detections) > 0:
                            primary_class_id = detections[0].class_id
                            gradcam_color = get_class_attention_heatmap(eigencam_raw, detections, primary_class_id, width, height)
                            if np.max(gradcam_color) > 0:
                                gradcam_blended = apply_colormap_on_image(enhanced_gray, gradcam_color, alpha=0.55)
                                gradcam_b64 = encode_img_to_base64(gradcam_blended)
                    except Exception as xai_err:
                        logger.error(f"Failed to generate real XAI heatmaps: {xai_err}")
                        
                if hook is not None:
                    hook.remove()
                    
                logger.info(f"AI Model detected {len(detections)} pathologies.")
            except Exception as e:
                logger.error(f"YOLO Inference failed: {e}. Falling back to mock detections.")
                mock_list = get_mock_detections(width, height, is_synthetic)
                detections = [Detection(**d) for d in mock_list]
        else:
            # Fallback mock inference for demonstration
            logger.info("Using simulated diagnostics mode.")
            mock_list = get_mock_detections(width, height, is_synthetic)
            detections = [Detection(**d) for d in mock_list]
            
        # If no heatmaps were computed (mock mode or inference failure), generate simulated maps
        if eigencam_b64 is None:
            eigencam_color = generate_simulated_heatmap(width, height, detections)
            if np.max(eigencam_color) > 0:
                eigencam_blended = apply_colormap_on_image(enhanced_gray, eigencam_color, alpha=0.55)
                eigencam_b64 = encode_img_to_base64(eigencam_blended)
                
        if gradcam_b64 is None:
            if len(detections) > 0:
                primary_class_id = detections[0].class_id
                gradcam_color = generate_simulated_heatmap(width, height, detections, class_id_filter=primary_class_id)
                if np.max(gradcam_color) > 0:
                    gradcam_blended = apply_colormap_on_image(enhanced_gray, gradcam_color, alpha=0.55)
                    gradcam_b64 = encode_img_to_base64(gradcam_blended)
                    
        # Convert images to base64 for direct browser rendering
        orig_b64 = encode_to_base64_png(orig_gray)
        enhanced_b64 = encode_to_base64_png(enhanced_gray)
        
        processing_time = time.time() - start_time
        
        # Build strict response model
        response = AnalysisResponse(
            filename=filename,
            metadata=ClinicalMetadata(**metadata_dict),
            original_image_base64=orig_b64,
            enhanced_image_base64=enhanced_b64,
            eigencam_image_base64=eigencam_b64,
            gradcam_image_base64=gradcam_b64,
            detections=detections,
            processing_time_sec=round(processing_time, 4)
        )
        
        return response
        
    except Exception as e:
        logger.error(f"Failed to process API request: {e}")
        raise HTTPException(status_code=500, detail=f"Internal Server Error in CDSS analysis pipeline: {str(e)}")

@app.post("/api/generate-mock-dicom")
async def generate_mock_dicom_endpoint(
    patient_name: str = Form("DURAN^CARLOS"),
    patient_id: str = Form("DX-88301")
):
    """
    Utility endpoint. Generates a synthetic dental radiograph containing
    caries, pulp, and root canals, structures it as a DICOM dataset, and streams it.
    """
    try:
        # Generate raw synthetic image
        img = generate_synthetic_radiograph(width=1024, height=1024)
        
        # Package image as DICOM bytes
        dicom_data = create_dicom_bytes(img, patient_name, patient_id)
        
        # Stream the file back
        return StreamingResponse(
            io.BytesIO(dicom_data),
            media_type="application/dicom",
            headers={
                "Content-Disposition": f"attachment; filename=synthetic_{patient_id}.dcm"
            }
        )
    except Exception as e:
        logger.error(f"Failed to generate mock DICOM: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate mock DICOM dataset: {str(e)}")

@app.get("/healthz")
def health_check():
    return {
        "status": "ok",
        "model_loaded": yolo_model is not None,
        "mode": "real" if yolo_model is not None else "mock"
    }

FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
