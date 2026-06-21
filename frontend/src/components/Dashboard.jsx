import React, { useState } from 'react';
import { Upload, FileDown, ShieldCheck, Activity, Image as ImageIcon, HeartPulse, RefreshCw, AlertCircle } from 'lucide-react';
import XRayViewer from './XRayViewer';
import ReportGenerator from './ReportGenerator';

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '');

export default function Dashboard() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [analysisData, setAnalysisData] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  // Trigger simulated DICOM download
  const handleDownloadMockDicom = async (e) => {
    e.stopPropagation();
    try {
      setLoading(true);
      setError(null);
      
      const formData = new FormData();
      formData.append('patient_name', 'DURAN^CARLOS');
      formData.append('patient_id', 'DX-88301');

      const response = await fetch(`${API_URL}/api/generate-mock-dicom`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Error generating mock DICOM');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'synthetic_DX-88301.dcm';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('No se pudo conectar con el servidor backend FastAPI. Asegúrate de que esté corriendo en el puerto 8000.');
    } finally {
      setLoading(false);
    }
  };

  // Run end-to-end analysis directly with synthetic image
  const handleLoadSyntheticDirectly = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // 1. Fetch synthetic DICOM bytes
      const formData = new FormData();
      formData.append('patient_name', 'MARTINEZ^HELENA');
      formData.append('patient_id', 'DX-77402');

      const dcmResponse = await fetch(`${API_URL}/api/generate-mock-dicom`, {
        method: 'POST',
        body: formData,
      });

      if (!dcmResponse.ok) throw new Error('Error al conectar con el backend');

      const blob = new Blob([await dcmResponse.arrayBuffer()], { type: 'application/dicom' });
      const file = new File([blob], 'synthetic_HELENA.dcm', { type: 'application/dicom' });

      // 2. Upload file to analyzer
      const analyzeForm = new FormData();
      analyzeForm.append('file', file);

      const analyzeResponse = await fetch(`${API_URL}/api/analyze`, {
        method: 'POST',
        body: analyzeForm,
      });

      if (!analyzeResponse.ok) throw new Error('Error al analizar radiografía sintética');

      const result = await analyzeResponse.json();
      setAnalysisData(result);
    } catch (err) {
      setError(err.message || 'El servidor backend FastAPI no responde en http://127.0.0.1:8000. Por favor inicializa el backend.');
    } finally {
      setLoading(false);
    }
  };

  // Drag and Drop handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await uploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files[0]) {
      await uploadFile(e.target.files[0]);
    }
  };

  const uploadFile = async (file) => {
    try {
      setLoading(true);
      setError(null);

      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_URL}/api/analyze`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Fallo en la comunicación con el modelo YOLOv11.');
      }

      const result = await response.json();
      setAnalysisData(result);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error de conexión con el backend.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setAnalysisData(null);
    setError(null);
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row gap-6 p-4 md:p-6 max-w-7xl w-full mx-auto">
      
      {/* Sidebar Instructions / Clinical Data */}
      <div className="w-full md:w-80 shrink-0 flex flex-col gap-5">
        
        {/* CDSS Indicator card */}
        <div className="bg-medical-panel rounded-xl border border-medical-border p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <HeartPulse className="text-teal-400 w-6 h-6 animate-pulse" />
            <h2 className="text-lg font-bold tracking-tight text-white">Dental CDSS</h2>
          </div>
          <p className="text-xs text-medical-textMuted leading-relaxed">
            Soporte de Inteligencia Artificial para la detección automática de patologías dentarias en radiografías Periapicales, Bitewing y Panorámicas.
          </p>
          <div className="flex flex-col gap-2 border-t border-medical-border pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Estado del Backend:</span>
              <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span> Conectado
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium">Detector YOLO:</span>
              <span className="text-teal-400 font-semibold">v11 (1024px)</span>
            </div>
          </div>
        </div>

        {/* Dataset Reference Info */}
        <div className="bg-medical-panel rounded-xl border border-medical-border p-5 flex flex-col gap-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-teal-400">Model Data Standard</h3>
          <p className="text-[11px] text-medical-textMuted leading-normal">
            Entrenado con estructuras de anotación YOLO basadas en <strong className="text-slate-300">Tufts Dental Database</strong> (Panorámicas OPG) y <strong className="text-slate-300">Dental Cavity Kaggle Dataset</strong> (Periapicales).
          </p>
          <div className="text-[10px] bg-slate-900 border border-slate-800 rounded p-2.5 flex flex-col gap-1">
            <span className="font-semibold text-slate-300">Clases Clínicas Admitidas:</span>
            <span className="text-slate-400">0: Caries Incipiente</span>
            <span className="text-slate-400">1: Caries Profunda</span>
            <span className="text-slate-400">2: Tratamiento Conducto Previos</span>
            <span className="text-slate-400">3: Pérdida Ósea Alveolar</span>
          </div>
        </div>

        {/* Diagnostic Simulator Tool */}
        <div className="bg-medical-panel rounded-xl border border-medical-border p-5 flex flex-col gap-3.5">
          <div className="flex items-center gap-1.5">
            <Activity className="text-teal-400 w-4 h-4" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Simulador DICOM Médico</h3>
          </div>
          <p className="text-[11px] text-medical-textMuted leading-normal">
            ¿No tienes archivos radiológicos (.dcm) en este equipo? Genera y descarga una radiografía sintética estructurada clínicamente para probar.
          </p>
          <button
            onClick={handleDownloadMockDicom}
            disabled={loading}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 border border-dashed border-teal-700/50 text-teal-400 hover:text-teal-300 hover:border-teal-500 rounded bg-teal-950/20 text-xs font-bold transition-all disabled:opacity-50 hover-scale"
          >
            <FileDown className="w-4 h-4" />
            Descargar DICOM Sim.
          </button>
        </div>
      </div>

      {/* Main Panel */}
      <div className="flex-1 flex flex-col gap-6">
        {error && (
          <div className="bg-red-950/30 border border-red-900/50 rounded-xl p-4 flex gap-3 text-red-300 items-start">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-400 mt-0.5" />
            <div className="flex-1 flex flex-col gap-1.5">
              <span className="font-bold text-sm">Error en el Pipeline de Análisis</span>
              <p className="text-xs leading-relaxed">{error}</p>
            </div>
          </div>
        )}

        {loading ? (
          /* Processing Loader */
          <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center bg-medical-panel rounded-2xl border border-medical-border p-8 text-center gap-4">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 rounded-full border-4 border-slate-800"></div>
              <div className="absolute inset-0 rounded-full border-4 border-teal-500 border-t-transparent animate-spin"></div>
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-bold text-slate-200">Procesando Radiografía Dental</h3>
              <p className="text-xs text-medical-textMuted max-w-sm">
                Descomprimiendo matriz DICOM, ecualizando contraste adaptativo (CLAHE) y ejecutando inferencia médica YOLOv11...
              </p>
            </div>
          </div>
        ) : !analysisData ? (
          /* Upload State */
          <div className="flex-1 flex flex-col gap-5">
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`flex-1 min-h-[360px] flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
                dragActive 
                  ? 'border-teal-500 bg-teal-950/10' 
                  : 'border-slate-800 bg-medical-panel/50 hover:bg-medical-panel'
              }`}
            >
              <input
                id="file-upload"
                type="file"
                accept=".dcm,.dicom,.png,.jpeg,.jpg"
                className="hidden"
                onChange={handleFileChange}
              />
              
              <div className="w-14 h-14 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mb-4 text-slate-400">
                <Upload className="w-6 h-6 animate-bounce" />
              </div>
              
              <div className="flex flex-col gap-1 mb-6">
                <h3 className="text-base font-bold text-slate-200">Cargar Radiografía Dental</h3>
                <p className="text-xs text-medical-textMuted">
                  Arrastra y suelta tu archivo radiográfico aquí o haz clic para explorar.
                </p>
                <p className="text-[10px] text-slate-500 mt-1">
                  Formatos soportados: DICOM Clínico (.dcm) o Imagen Digital (.png, .jpeg, .jpg)
                </p>
              </div>

              <label
                htmlFor="file-upload"
                className="px-5 py-2.5 bg-teal-700 hover:bg-teal-600 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-teal-950/50 cursor-pointer hover-scale"
              >
                Buscar Archivo Radiológico
              </label>
            </div>

            {/* Direct Demonstration Card */}
            <div className="bg-teal-950/15 border border-teal-900/40 rounded-xl p-5 flex flex-col sm:flex-row gap-4 items-center justify-between">
              <div className="flex gap-3 items-start text-left">
                <ImageIcon className="text-teal-400 w-5 h-5 mt-0.5 shrink-0" />
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-slate-200">Prueba Rápida con Paciente de Simulación</span>
                  <p className="text-[11px] text-medical-textMuted leading-relaxed">
                    Ejecuta directamente un pre-análisis sobre una radiografía odontológica sintética que contiene caries simuladas profundas, iniciales, obturaciones y pérdida ósea.
                  </p>
                </div>
              </div>
              <button
                onClick={handleLoadSyntheticDirectly}
                className="px-4 py-2 border border-teal-600/80 hover:bg-teal-800 text-teal-300 hover:text-white rounded text-xs font-bold transition-all shrink-0 hover-scale"
              >
                Ejecutar Demostración Rápida
              </button>
            </div>
          </div>
        ) : (
          /* Results State */
          <div className="flex flex-col gap-6">
            {/* Header statistics block */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-medical-panel border border-medical-border p-4 rounded-xl">
              <div className="flex flex-col gap-0.5">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Paciente ID / Ficha</span>
                <span className="text-xs font-bold text-slate-200 truncate">{analysisData.metadata.patient_id}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Nombre Paciente</span>
                <span className="text-xs font-bold text-slate-200 truncate">{analysisData.metadata.patient_name}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Velocidad Inferencia</span>
                <span className="text-xs font-bold text-teal-400">{Math.round(analysisData.processing_time_sec * 1000)} ms</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Total Patologías</span>
                <span className="text-xs font-bold text-red-400">{analysisData.detections.length} identificadas</span>
              </div>
            </div>

            {/* Side by side image Viewer */}
            <XRayViewer
              originalImage={analysisData.original_image_base64}
              enhancedImage={analysisData.enhanced_image_base64}
              eigencamImage={analysisData.eigencam_image_base64}
              gradcamImage={analysisData.gradcam_image_base64}
              detections={analysisData.detections}
            />

            {/* Report Generator */}
            <ReportGenerator
              metadata={analysisData.metadata}
              detections={analysisData.detections}
            />

            {/* Back button */}
            <div className="flex justify-end">
              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-bold transition-all hover-scale border border-slate-700"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Analizar Otra Radiografía
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
