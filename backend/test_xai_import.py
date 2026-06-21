try:
    from app.xai import YOLOActivationsHook, compute_eigencam_map, get_class_attention_heatmap, generate_simulated_heatmap
    from app.models import AnalysisResponse
    from app.main import app
    print("SUCCESS: XAI module imports and compiles successfully inside backend!")
except Exception as e:
    import traceback
    print("FAILURE: Error compiling/importing backend modules:")
    traceback.print_exc()
