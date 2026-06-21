from pydantic import BaseModel, Field
from typing import List, Optional

class BoundingBox(BaseModel):
    x_min: float = Field(..., description="Minimum x coordinate")
    y_min: float = Field(..., description="Minimum y coordinate")
    x_max: float = Field(..., description="Maximum x coordinate")
    y_max: float = Field(..., description="Maximum y coordinate")

class Detection(BaseModel):
    class_id: int = Field(..., description="YOLO integer class index")
    class_name: str = Field(..., description="Clinical label corresponding to class_id")
    confidence: float = Field(..., description="Confidence score from YOLO model between 0.0 and 1.0")
    box_normalized: BoundingBox = Field(..., description="Normalized coordinates (0.0 to 1.0) relative to image size")
    box_pixels: BoundingBox = Field(..., description="Raw pixel coordinates on the image canvas")
    area_pixels: int = Field(..., description="Total pixel area covered by the detection bounding box (width * height in px)")

class ClinicalMetadata(BaseModel):
    is_dicom: bool = Field(..., description="True if input file is a DICOM radiograph, False if standard image")
    patient_name: str = Field(..., description="Extracted patient name or default anonymized string")
    patient_id: str = Field(..., description="Patient ID extracted from DICOM header")
    study_date: str = Field(..., description="Study or capture date from DICOM header")
    modality: str = Field(..., description="Imaging modality (e.g. DX for Digital X-Ray, OPG for Panoramic)")
    manufacturer: str = Field(..., description="Scanner or sensor manufacturer extracted from DICOM")

class AnalysisResponse(BaseModel):
    filename: str = Field(..., description="Name of the processed image file")
    metadata: ClinicalMetadata = Field(..., description="Extracted DICOM or standard file metadata")
    original_image_base64: str = Field(..., description="Base64 encoded string of the original grayscale image")
    enhanced_image_base64: str = Field(..., description="Base64 encoded string of the CLAHE-enhanced grayscale image")
    eigencam_image_base64: Optional[str] = Field(None, description="Base64 encoded string of the EigenCAM attention heatmap")
    gradcam_image_base64: Optional[str] = Field(None, description="Base64 encoded string of the Grad-CAM++ class attention heatmap")
    detections: List[Detection] = Field(..., description="List of all pathologies detected by the AI model")
    processing_time_sec: float = Field(..., description="Server processing time in seconds")

