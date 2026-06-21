import cv2
import numpy as np
import io
import logging

logger = logging.getLogger(__name__)

# Try to import pydicom; if not present, log a warning and use mock fallbacks
try:
    import pydicom
    PYDICOM_AVAILABLE = True
except ImportError:
    PYDICOM_AVAILABLE = False
    logger.warning("pydicom is not installed. DICOM processing will fall back to simulation mode.")

def apply_clahe(image: np.ndarray, clip_limit: float = 3.0, tile_grid_size: tuple = (8, 8)) -> np.ndarray:
    """
    Applies CLAHE contrast enhancement to a 2D grayscale image.
    """
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image.copy()
        
    clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=tile_grid_size)
    return clahe.apply(gray)

def apply_windowing(pixel_array: np.ndarray, window_center: float, window_width: float) -> np.ndarray:
    """
    Applies DICOM standard windowing (VOI LUT linear scaling) to convert high-depth pixels (e.g., 12/16-bit) to 8-bit.
    """
    # Formula: y = ((x - (wc - 0.5)) / (ww - 1) + 0.5) * 255
    # Clipping to [0, 255] range
    lower_bound = window_center - 0.5 - (window_width - 1) / 2
    upper_bound = window_center - 0.5 + (window_width - 1) / 2
    
    scaled = np.clip(pixel_array, lower_bound, upper_bound)
    scaled = ((scaled - lower_bound) / (upper_bound - lower_bound)) * 255.0
    return scaled.astype(np.uint8)

def process_dicom(dicom_bytes: bytes) -> tuple[np.ndarray, dict]:
    """
    Parses DICOM bytes, performs windowing (if window parameters exist in headers),
    converts to 8-bit grayscale, and extracts clinical metadata.
    
    Returns:
        tuple containing (grayscale_image, metadata_dict)
    """
    metadata = {
        "is_dicom": True,
        "patient_name": "ANONYMOUS",
        "patient_id": "UNKNOWN",
        "study_date": "N/A",
        "modality": "DX", # Digital Radiography default
        "manufacturer": "N/A"
    }
    
    if not PYDICOM_AVAILABLE:
        # If pydicom is not installed, simulate by decoding bytes as normal image
        logger.warning("pydicom unavailable; decoding as standard image fallback.")
        nparr = np.frombuffer(dicom_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_GRAYSCALE)
        if img is None:
            # Generate dummy gray canvas if decoding fails
            img = np.zeros((1024, 1024), dtype=np.uint8)
            metadata["patient_name"] = "SIMULATED PATIENT"
        return img, metadata

    try:
        # Load DICOM dataset from bytes
        dicom_stream = io.BytesIO(dicom_bytes)
        ds = pydicom.dcmread(dicom_stream)
        
        # Extract metadata securely (handling missing attributes)
        if hasattr(ds, "PatientName"):
            metadata["patient_name"] = str(ds.PatientName)
        if hasattr(ds, "PatientID"):
            metadata["patient_id"] = str(ds.PatientID)
        if hasattr(ds, "StudyDate"):
            metadata["study_date"] = str(ds.StudyDate)
        if hasattr(ds, "Modality"):
            metadata["modality"] = str(ds.Modality)
        if hasattr(ds, "Manufacturer"):
            metadata["manufacturer"] = str(ds.Manufacturer)
            
        # Get raw pixel array
        pixel_array = ds.pixel_array
        
        # Apply window center/width mapping if present
        if hasattr(ds, "WindowCenter") and hasattr(ds, "WindowWidth"):
            wc = ds.WindowCenter
            ww = ds.WindowWidth
            
            # If multiple values exist, extract first
            if isinstance(wc, (list, pydicom.multival.MultiValue)):
                wc = wc[0]
            if isinstance(ww, (list, pydicom.multival.MultiValue)):
                ww = ww[0]
                
            try:
                gray_img = apply_windowing(pixel_array, float(wc), float(ww))
            except Exception as e:
                logger.error(f"Failed to apply DICOM windowing: {e}. Falling back to min-max scaling.")
                gray_img = normalize_min_max(pixel_array)
        else:
            gray_img = normalize_min_max(pixel_array)
            
        return gray_img, metadata
        
    except Exception as e:
        logger.error(f"Error parsing DICOM: {e}. Treating as standard image fallback.")
        nparr = np.frombuffer(dicom_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_GRAYSCALE)
        if img is None:
            img = np.zeros((1024, 1024), dtype=np.uint8)
        return img, metadata

def normalize_min_max(pixel_array: np.ndarray) -> np.ndarray:
    """
    Normalizes a pixel array between 0 and 255 and converts to uint8.
    """
    img_min = pixel_array.min()
    img_max = pixel_array.max()
    
    if img_max > img_min:
        normalized = ((pixel_array - img_min) / (img_max - img_min)) * 255.0
    else:
        normalized = np.zeros_like(pixel_array)
        
    return normalized.astype(np.uint8)

def prepare_image_for_api(image_bytes: bytes, filename: str) -> tuple[np.ndarray, np.ndarray, dict]:
    """
    Takes uploaded bytes, determines if DICOM or standard image, converts to grayscale,
    applies CLAHE, and returns both original and CLAHE-enhanced grayscale images.
    
    Returns:
        tuple containing (original_gray, enhanced_gray, metadata)
    """
    is_dicom_extension = filename.lower().endswith(('.dcm', '.dicom'))
    is_dicom_magic = len(image_bytes) > 132 and image_bytes[128:132] == b"DICM"
    
    if is_dicom_extension or is_dicom_magic:
        # Process as DICOM
        orig_gray, metadata = process_dicom(image_bytes)
    else:
        # Process as standard image
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            # Empty canvas fallback
            orig_gray = np.zeros((1024, 1024), dtype=np.uint8)
        else:
            orig_gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            
        metadata = {
            "is_dicom": False,
            "patient_name": "Standard Upload",
            "patient_id": "N/A",
            "study_date": "N/A",
            "modality": "Dental Photo / X-Ray Import",
            "manufacturer": "N/A"
        }
        
    # Apply CLAHE on the original grayscale
    enhanced_gray = apply_clahe(orig_gray)
    
    return orig_gray, enhanced_gray, metadata
