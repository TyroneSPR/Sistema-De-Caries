import argparse
from ultralytics import YOLO
import torch

def train_clinical_yolo(
    data_yaml_path: str = "data.yaml",
    model_size: str = "m",
    epochs: int = 100,
    batch_size: int = 8,
    img_size: int = 1024,
    device: str = "0" if torch.cuda.is_available() else "cpu"
):
    """
    Trains a clinical YOLOv11 model for dental pathology detection.
    Optimized for high-resolution grayscale medical radiographs.
    
    Args:
        data_yaml_path: Path to dataset data.yaml file
        model_size: YOLOv11 size suffix ('n', 's', 'm', 'l', 'x')
        epochs: Number of training epochs
        batch_size: Batch size (adjust based on GPU VRAM; imgsz=1024 consumes high VRAM)
        img_size: Image size for training (1024 recommended for medical images)
        device: CUDA device index or 'cpu'
    """
    # Build model name (e.g. yolo11m.pt or yolo11x.pt)
    # Note: Ultralytics released YOLOv11 as 'yolo11n.pt', 'yolo11m.pt', etc.
    model_name = f"yolo11{model_size}.pt"
    print(f"Initializing model: {model_name}")
    print(f"Training on device: {device}")
    
    # Load model pre-trained weights
    model = YOLO(model_name)
    
    # Train the model with clinical hyperparameters
    # Since radiographs are grayscale/low-contrast, we turn off color jittering (hue, saturation)
    # but keep value (brightness/contrast) modifications and spatial augmentations.
    results = model.train(
        data=data_yaml_path,
        epochs=epochs,
        batch=batch_size,
        imgsz=img_size,
        device=device,
        project="dental_cdss",
        name=f"yolo11{model_size}_clinical",
        
        # Medical Image Hyperparameter Optimizations
        hsv_h=0.0,      # Disable hue changes (radiographs are single-channel/grayscale)
        hsv_s=0.0,      # Disable saturation changes
        hsv_v=0.15,     # Allow mild brightness/contrast variance (value)
        degrees=10.0,   # Mild rotations to account for slight head/sensor tilts
        translate=0.1,  # Position translation
        scale=0.15,     # Zoom in/out to handle different resolution/zoom X-rays
        fliplr=0.5,     # Horizontal flipping (symmetry is valid in dental arches)
        flipud=0.0,     # No vertical flipping (teeth roots should not point upwards)
        mosaic=0.5,     # Mild mosaic to prevent background overfitting
        mixup=0.15,     # Mixup for overlapping structures
        
        # Training optimizations
        val=True,       # Evaluate on validation set after each epoch
        save=True,      # Save checkpoints
        cache=True,     # Cache images in RAM for faster training if hardware allows
        workers=8,      # Number of dataloader workers
    )
    
    print("Training Completed successfully!")
    print(f"Model saved under: {results.save_dir}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train YOLOv11 on Dental Radiographs.")
    parser.add_argument("--data", type=str, default="data.yaml", help="Path to data.yaml")
    parser.add_argument("--size", type=str, default="m", choices=["n", "s", "m", "l", "x"], help="YOLOv11 size (m=medium, x=extra large)")
    parser.add_argument("--epochs", type=int, default=100, help="Number of training epochs")
    parser.add_argument("--batch", type=int, default=8, help="Batch size (reduce if out of memory)")
    parser.add_argument("--imgsz", type=int, default=1024, help="Image size (e.g. 1024)")
    parser.add_argument("--device", type=str, default=None, help="Device (e.g. 0 or cpu)")
    
    args = parser.parse_args()
    
    device_val = args.device if args.device is not None else ("0" if torch.cuda.is_available() else "cpu")
    
    train_clinical_yolo(
        data_yaml_path=args.data,
        model_size=args.size,
        epochs=args.epochs,
        batch_size=args.batch,
        img_size=args.imgsz,
        device=device_val
    )
