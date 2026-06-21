import cv2
import numpy as np
import os
import argparse

def apply_clahe(image: np.ndarray, clip_limit: float = 3.0, tile_grid_size: tuple = (8, 8)) -> np.ndarray:
    """
    Applies Contrast Limited Adaptive Histogram Equalization (CLAHE) to an image.
    This is highly recommended for medical radiographs to highlight low-contrast structures.
    
    Args:
        image: Input image (BGR or grayscale).
        clip_limit: Threshold for contrast limiting.
        tile_grid_size: Size of grid for histogram equalization.
        
    Returns:
        Enhanced image (grayscale).
    """
    # Convert to grayscale if it is in BGR/RGB
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image.copy()
        
    # Create CLAHE object
    clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=tile_grid_size)
    enhanced = clahe.apply(gray)
    
    return enhanced

def process_directory(input_dir: str, output_dir: str, clip_limit: float = 3.0, tile_grid_size: tuple = (8, 8)):
    """
    Processes all image files in input_dir and saves CLAHE-enhanced versions in output_dir.
    """
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
        
    supported_extensions = ('.png', '.jpg', '.jpeg', '.tif', '.tiff', '.bmp')
    files = [f for f in os.listdir(input_dir) if f.lower().endswith(supported_extensions)]
    
    print(f"Found {len(files)} files to process in {input_dir}.")
    
    for filename in files:
        input_path = os.path.join(input_dir, filename)
        output_path = os.path.join(output_dir, filename)
        
        # Read image
        img = cv2.imread(input_path)
        if img is None:
            print(f"Warning: Could not read image {input_path}. Skipping.")
            continue
            
        # Apply CLAHE
        enhanced = apply_clahe(img, clip_limit, tile_grid_size)
        
        # Save output (save as single channel grayscale or 3-channel for YOLO training consistency)
        # YOLO typically accepts 3-channel images, so we'll save it as BGR (by replicating the channel)
        enhanced_bgr = cv2.cvtColor(enhanced, cv2.COLOR_GRAY2BGR)
        cv2.imwrite(output_path, enhanced_bgr)
        print(f"Processed: {filename} -> {output_path}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Preprocess Dental Radiographs using CLAHE.")
    parser.add_argument("--input_dir", type=str, required=True, help="Directory containing raw dental X-rays")
    parser.add_argument("--output_dir", type=str, required=True, help="Directory to save preprocessed images")
    parser.add_argument("--clip_limit", type=float, default=3.0, help="CLAHE clip limit")
    parser.add_argument("--grid_size", type=int, default=8, help="CLAHE tile grid size (N x N)")
    
    args = parser.parse_args()
    
    process_directory(
        input_dir=args.input_dir,
        output_dir=args.output_dir,
        clip_limit=args.clip_limit,
        tile_grid_size=(args.grid_size, args.grid_size)
    )
