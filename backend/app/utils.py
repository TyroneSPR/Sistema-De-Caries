import numpy as np
import cv2
import io
import logging

logger = logging.getLogger(__name__)

# Try to import pydicom
try:
    import pydicom
    from pydicom.dataset import Dataset, FileDataset
    from pydicom.uid import ExplicitVRLittleEndian, SecondaryCaptureImageStorage, generate_uid
    PYDICOM_AVAILABLE = True
except ImportError:
    PYDICOM_AVAILABLE = False

def generate_synthetic_radiograph(width: int = 1024, height: int = 1024) -> np.ndarray:
    """
    Generates a synthetic, realistic dental radiograph (grayscale) using OpenCV.
    Draws a jaw bone curve, teeth (enamel, dentin, pulp), a cavity, and a root canal.
    """
    # 1. Background: Dark gray gradient simulating air and jaw bone tissue
    img = np.zeros((height, width), dtype=np.uint8)
    
    # Create dark vertical/radial gradients
    for y in range(height):
        # Base jaw bone density (radiopacity increases towards bottom)
        val = int(30 + (y / height) * 80)
        img[y, :] = val
        
    # Add noise simulating radiograph film grain
    noise = np.random.normal(0, 5, img.shape).astype(np.int16)
    img = np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)
    
    # Apply moderate blur to make the bone look organic
    img = cv2.GaussianBlur(img, (21, 21), 0)
    
    # Draw a radio-opaque jaw bone arch (lighter gray)
    cv2.ellipse(img, (width // 2, height + 100), (width // 2 + 100, height // 2), 0, 180, 360, 120, -1)
    img = cv2.GaussianBlur(img, (45, 45), 0)
    
    # 2. Draw Teeth (White-ish/Light-gray blocks with crowns and roots)
    # Let's align 5 teeth along the middle
    num_teeth = 5
    tooth_width = width // (num_teeth + 2)
    start_x = tooth_width
    
    for i in range(num_teeth):
        tc_x = start_x + (i * tooth_width) + tooth_width // 2
        tc_y = height // 2 - 50 + int(np.sin(i * 0.8) * 40) # slightly curved alignment
        
        # Enamel (Crown) - Outermost, high density (190-210)
        cv2.ellipse(img, (tc_x, tc_y), (tooth_width // 2 - 10, tooth_width // 2 + 10), 0, 0, 360, 200, -1)
        
        # Root (Elongated downward)
        root_pts = np.array([
            [tc_x - tooth_width // 4, tc_y + 10],
            [tc_x + tooth_width // 4, tc_y + 10],
            [tc_x + 5, tc_y + tooth_width + 40],
            [tc_x - 5, tc_y + tooth_width + 40]
        ], dtype=np.int32)
        cv2.fillPoly(img, [root_pts], 180)
        
        # Dentin (Inner layer, slightly darker than enamel: 160)
        cv2.ellipse(img, (tc_x, tc_y), (tooth_width // 3 - 5, tooth_width // 3 + 5), 0, 0, 360, 160, -1)
        
        # Pulp Chamber (Innermost tissue, dark/radio-lucent: 70)
        cv2.ellipse(img, (tc_x, tc_y + 10), (8, 25), 0, 0, 360, 60, -1)
        # Pulp root canals (thin dark lines running down)
        cv2.line(img, (tc_x, tc_y + 20), (tc_x, tc_y + tooth_width + 20), 60, 2)
        
        # Special Features on specific teeth for AI Detections:
        if i == 1:
            # Tooth 1: Deep Caries (Class 1) - Dark region eating into dentin/pulp
            cv2.circle(img, (tc_x + 15, tc_y - 5), 16, 50, -1)
        elif i == 2:
            # Tooth 2: Incipient Caries (Class 0) - Small dark spot on enamel boundary
            cv2.circle(img, (tc_x - 22, tc_y - 15), 8, 80, -1)
        elif i == 3:
            # Tooth 3: Prior Root Canal Treatment (Class 2)
            # Fill the pulp chamber with extremely dense gutta-percha / sealer (Bright white: 245)
            cv2.ellipse(img, (tc_x, tc_y + 10), (8, 25), 0, 0, 360, 245, -1)
            cv2.line(img, (tc_x, tc_y + 20), (tc_x, tc_y + tooth_width + 25), 245, 4)
            # Add a metal crown overlay (very bright: 250)
            cv2.ellipse(img, (tc_x, tc_y), (tooth_width // 2 - 8, tooth_width // 2 + 5), 0, 0, 180, 250, -1)
            
    # Bone Loss (Class 3) - Dark hollow shadow in the alveolar bone between teeth 1 and 2
    cv2.ellipse(img, (start_x + tooth_width + 15, height // 2 + 80), (35, 60), 15, 0, 360, 55, -1)
    
    # Final blur to blend structures like actual scatter radiation in radiographs
    img = cv2.GaussianBlur(img, (7, 7), 0)
    
    return img

def create_dicom_bytes(img: np.ndarray, patient_name: str = "DURAN^CARLOS", patient_id: str = "DX-88301") -> bytes:
    """
    Saves a grayscale numpy array into standard DICOM bytes.
    If pydicom is not available, returns raw encoded PNG bytes.
    """
    if not PYDICOM_AVAILABLE:
        logger.warning("pydicom is not loaded. Returning raw PNG bytes instead of DICOM.")
        _, encoded = cv2.imencode('.png', img)
        return encoded.tobytes()
        
    try:
        # Create standard file metadata
        file_meta = Dataset()
        file_meta.MediaStorageSOPClassUID = SecondaryCaptureImageStorage
        file_meta.MediaStorageSOPInstanceUID = generate_uid()
        file_meta.ImplementationClassUID = generate_uid()
        file_meta.TransferSyntaxUID = ExplicitVRLittleEndian
        
        # Create FileDataset
        ds = FileDataset("synthetic.dcm", {}, file_meta=file_meta, preamble=b"\0" * 128)
        
        # Standard clinical attributes
        ds.PatientName = patient_name
        ds.PatientID = patient_id
        ds.StudyDate = "20260618"
        ds.Modality = "DX" # Digital Radiography
        ds.Manufacturer = "DentalAI-Simulated"
        ds.SOPClassUID = SecondaryCaptureImageStorage
        ds.SOPInstanceUID = file_meta.MediaStorageSOPInstanceUID
        ds.StudyInstanceUID = generate_uid()
        ds.SeriesInstanceUID = generate_uid()
        
        # Image description
        ds.Rows = img.shape[0]
        ds.Cols = img.shape[1]
        ds.SamplesPerPixel = 1
        ds.PhotometricInterpretation = "MONOCHROME2"
        ds.BitsAllocated = 8
        ds.BitsStored = 8
        ds.HighBit = 7
        ds.PixelRepresentation = 0
        
        # Write pixel data
        ds.PixelData = img.tobytes()
        
        # Save to raw bytes in memory
        out_stream = io.BytesIO()
        ds.save_as(out_stream, write_like_original=False)
        return out_stream.getvalue()
        
    except Exception as e:
        logger.error(f"Failed to compile DICOM: {e}")
        _, encoded = cv2.imencode('.png', img)
        return encoded.tobytes()

def get_mock_detections(img_w: int, img_h: int, is_synthetic: bool = False) -> list[dict]:
    """
    Provides mock detection bounding boxes matching the classes:
    [0: Caries_Incipiente, 1: Caries_Profunda, 2: Tratamiento_Conducto_Previo, 3: Pérdida_Ósea]
    
    If 'is_synthetic' is True, coordinates align exactly with the generated image features.
    """
    # Classes mapping
    classes = {
        0: "Caries_Incipiente",
        1: "Caries_Profunda",
        2: "Tratamiento_Conducto_Previo",
        3: "Pérdida_Ósea"
    }
    
    if is_synthetic:
        # Bounding boxes mapped to generate_synthetic_radiograph logic for a 1024x1024 canvas.
        # We scale coordinates dynamically if the canvas size differs.
        def scale(val, max_orig=1024, max_dest=img_w):
            return (val / max_orig) * max_dest
            
        def scale_y(val, max_orig=1024, max_dest=img_h):
            return (val / max_orig) * max_dest
            
        # Coordinates aligned with drawing logic:
        # i=1: tc_x = start_x + tooth_width + tooth_width//2 = (1024/7)*2 + (1024/14) = 292 + 73 = 365. tc_y = 512-50 + sin(0.8)*40 = 462 + 28 = 490.
        # Let's write hardcoded coordinates optimized for 1024x1024
        
        raw_detections = [
            {
                "class_id": 1,
                "x_min": 350, "y_min": 430, "x_max": 410, "y_max": 490, # Tooth 1 (Deep Caries)
                "confidence": 0.94
            },
            {
                "class_id": 0,
                "x_min": 470, "y_min": 435, "x_max": 510, "y_max": 475, # Tooth 2 (Incipient Caries)
                "confidence": 0.81
            },
            {
                "class_id": 2,
                "x_min": 670, "y_min": 420, "x_max": 770, "y_max": 650, # Tooth 3 (Root Canal)
                "confidence": 0.98
            },
            {
                "class_id": 3,
                "x_min": 395, "y_min": 520, "x_max": 465, "y_max": 620, # Alveolar Bone Loss between tooth 1 and 2
                "confidence": 0.87
            }
        ]
    else:
        # General mockup bounding boxes for standard files
        raw_detections = [
            {
                "class_id": 0,
                "x_min": int(img_w * 0.25), "y_min": int(img_h * 0.40),
                "x_max": int(img_w * 0.31), "y_max": int(img_h * 0.47),
                "confidence": 0.76
            },
            {
                "class_id": 1,
                "x_min": int(img_w * 0.52), "y_min": int(img_h * 0.38),
                "x_max": int(img_w * 0.60), "y_max": int(img_h * 0.48),
                "confidence": 0.89
            },
            {
                "class_id": 3,
                "x_min": int(img_w * 0.42), "y_min": int(img_h * 0.52),
                "x_max": int(img_w * 0.50), "y_max": int(img_h * 0.65),
                "confidence": 0.82
            }
        ]
        
    detections = []
    for raw in raw_detections:
        x_min, y_min = raw["x_min"], raw["y_min"]
        x_max, y_max = raw["x_max"], raw["y_max"]
        
        # Calculate width, height and pixel area
        width = x_max - x_min
        height = y_max - y_min
        area = int(width * height)
        
        # Prepare response model dictionaries
        detections.append({
            "class_id": raw["class_id"],
            "class_name": classes[raw["class_id"]],
            "confidence": raw["confidence"],
            "box_normalized": {
                "x_min": float(x_min / img_w),
                "y_min": float(y_min / img_h),
                "x_max": float(x_max / img_w),
                "y_max": float(y_max / img_h)
            },
            "box_pixels": {
                "x_min": float(x_min),
                "y_min": float(y_min),
                "x_max": float(x_max),
                "y_max": float(y_max)
            },
            "area_pixels": area
        })
        
    return detections
