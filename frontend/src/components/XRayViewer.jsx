import React, { useState } from 'react';
import { Eye, EyeOff, Sparkles, Layers, Flame } from 'lucide-react';

const CLASS_CONFIGS = {
  0: {
    label: "Caries Incipiente",
    borderColor: "border-clinical-incipient",
    textColor: "text-clinical-incipient",
    bgColor: "bg-clinical-incipient/15",
    colorHex: "#FBBF24"
  },
  1: {
    label: "Caries Profunda",
    borderColor: "border-clinical-deep",
    textColor: "text-clinical-deep",
    bgColor: "bg-clinical-deep/15",
    colorHex: "#EF4444"
  },
  2: {
    label: "Tratamiento Conducto Previo",
    borderColor: "border-clinical-rootcanal",
    textColor: "text-clinical-rootcanal",
    bgColor: "bg-clinical-rootcanal/15",
    colorHex: "#8B5CF6"
  },
  3: {
    label: "Pérdida Ósea",
    borderColor: "border-clinical-boneloss",
    textColor: "text-clinical-boneloss",
    bgColor: "bg-clinical-boneloss/15",
    colorHex: "#F97316"
  }
};

export default function XRayViewer({ 
  originalImage, 
  enhancedImage, 
  eigencamImage, 
  gradcamImage, 
  detections 
}) {
  const [showOverlays, setShowOverlays] = useState(true);
  const [hoveredBox, setHoveredBox] = useState(null);
  const [activeTab, setActiveTab] = useState('side-by-side'); // 'side-by-side' | 'overlay'
  const [activeFilter, setActiveFilter] = useState('clahe'); // 'clahe' | 'eigencam' | 'gradcam'

  const getDisplayImage = () => {
    if (activeFilter === 'eigencam') return eigencamImage || enhancedImage;
    if (activeFilter === 'gradcam') return gradcamImage || enhancedImage;
    return enhancedImage;
  };

  const getRightTitle = () => {
    if (activeFilter === 'eigencam') return 'Mapa Saliencia EigenCAM (Atención General)';
    if (activeFilter === 'gradcam') return 'Mapa Saliencia Grad-CAM++ (Foco de Patología)';
    return 'Procesamiento CLAHE + BBoxes de IA';
  };

  return (
    <div className="w-full flex flex-col gap-4">
      
      {/* Viewer Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between bg-medical-panel px-4 py-3.5 rounded-xl border border-medical-border gap-4">
        
        {/* Title */}
        <div className="flex items-center gap-2">
          <Layers className="text-teal-400 w-5 h-5" />
          <span className="font-semibold text-sm text-slate-200">Visor Radiográfico Clínico CDSS</span>
          <span className="text-[10px] bg-slate-800 text-slate-400 border border-slate-700 px-2 py-0.5 rounded font-mono">
            {activeTab.toUpperCase()}
          </span>
        </div>

        {/* Tab Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Tab Selector */}
          <div className="flex bg-medical-bg p-1 rounded-md border border-medical-border">
            <button
              onClick={() => setActiveTab('side-by-side')}
              className={`px-3 py-1 rounded text-xs transition-colors font-medium ${
                activeTab === 'side-by-side' ? 'bg-teal-700 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Lado a Lado
            </button>
            <button
              onClick={() => setActiveTab('overlay')}
              className={`px-3 py-1 rounded text-xs transition-colors font-medium ${
                activeTab === 'overlay' ? 'bg-teal-700 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Superposición Simple
            </button>
          </div>

          {/* Overlays Toggle */}
          <button
            onClick={() => setShowOverlays(!showOverlays)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              showOverlays 
                ? 'bg-teal-800/80 text-teal-300 hover:bg-teal-700 border border-teal-600/30' 
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {showOverlays ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {showOverlays ? 'Ocultar Patologías' : 'Mostrar Patologías'}
          </button>

        </div>
      </div>

      {/* Saliency Layer Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-medical-panel/40 px-4 py-2.5 rounded-xl border border-medical-border/60 text-xs">
        <div className="flex items-center gap-1.5 text-slate-300 font-medium">
          <Sparkles className="w-4 h-4 text-teal-400 animate-pulse" />
          <span>Capa Explicable de Diagnóstico (XAI):</span>
        </div>
        <div className="flex bg-slate-950 border border-slate-800 p-0.5 rounded">
          <button
            onClick={() => setActiveFilter('clahe')}
            className={`px-3.5 py-1 rounded text-[11px] transition-all font-medium ${
              activeFilter === 'clahe' 
                ? 'bg-teal-950 text-teal-400 border border-teal-500/25 shadow shadow-teal-950/50' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Filtro CLAHE
          </button>
          <button
            onClick={() => setActiveFilter('eigencam')}
            className={`px-3.5 py-1 rounded text-[11px] transition-all font-medium ${
              activeFilter === 'eigencam' 
                ? 'bg-teal-950 text-teal-400 border border-teal-500/25 shadow shadow-teal-950/50' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            EigenCAM (Atención General)
          </button>
          <button
            onClick={() => setActiveFilter('gradcam')}
            className={`px-3.5 py-1 rounded text-[11px] transition-all font-medium ${
              activeFilter === 'gradcam' 
                ? 'bg-teal-950 text-teal-400 border border-teal-500/25 shadow shadow-teal-950/50' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Grad-CAM++ (Foco de Patología)
          </button>
        </div>
      </div>

      {/* Main Images Display area */}
      <div className="w-full bg-[#030712] p-4 rounded-2xl border border-medical-border shadow-inner">
        {activeTab === 'side-by-side' ? (
          /* Side by Side Mode */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Left Image: Original X-Ray */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] text-slate-400 uppercase font-bold tracking-wider text-center">
                Radiografía Original (Grayscale)
              </span>
              <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black aspect-square flex items-center justify-center">
                {originalImage ? (
                  <img
                    src={originalImage}
                    alt="Radiografía Original"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-sm text-slate-500">Cargando original...</span>
                )}
              </div>
            </div>

            {/* Right Image: Enhanced/XAI + Overlays */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] text-slate-400 uppercase font-bold tracking-wider text-center flex items-center justify-center gap-1.5">
                {activeFilter !== 'clahe' ? <Flame className="w-3.5 h-3.5 text-red-500 animate-pulse" /> : <Sparkles className="w-3.5 h-3.5 text-teal-400" />}
                {getRightTitle()}
              </span>
              <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black aspect-square flex items-center justify-center">
                {getDisplayImage() ? (
                  <div className="relative max-h-full max-w-full aspect-square w-full h-full flex items-center justify-center">
                    
                    {/* Filter Image */}
                    <img
                      src={getDisplayImage()}
                      alt="Radiografía Procesada"
                      className="max-h-full max-w-full object-contain select-none pointer-events-none"
                    />

                    {/* AI Bounding Boxes Overlays (Scaled absolutely) */}
                    {showOverlays && detections.map((det, idx) => {
                      const box = det.box_normalized;
                      const config = CLASS_CONFIGS[det.class_id] || {
                        label: det.class_name,
                        borderColor: "border-teal-500",
                        textColor: "text-teal-500",
                        bgColor: "bg-teal-500/10",
                        colorHex: "#0D9488"
                      };
                      
                      const isHovered = hoveredBox === idx;

                      return (
                        <div
                          key={idx}
                          onMouseEnter={() => setHoveredBox(idx)}
                          onMouseLeave={() => setHoveredBox(null)}
                          className={`absolute border-2 ${config.borderColor} ${config.bgColor} cursor-pointer rounded transition-all duration-150 hover:border-white hover:z-20`}
                          style={{
                            top: `${box.y_min * 100}%`,
                            left: `${box.x_min * 100}%`,
                            width: `${(box.x_max - box.x_min) * 100}%`,
                            height: `${(box.y_max - box.y_min) * 100}%`,
                          }}
                        >
                          {/* Label overlay on top left of bounding box */}
                          <div 
                            className={`absolute -top-6 left-0 bg-slate-900 border border-slate-700 text-[10px] font-bold px-1.5 py-0.5 rounded shadow whitespace-nowrap z-10 flex items-center gap-1 transition-opacity ${
                              isHovered ? 'opacity-100' : 'opacity-75 md:opacity-0 hover:opacity-100'
                            }`}
                          >
                            <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: config.colorHex }}></span>
                            <span className="text-white">{config.label}</span>
                            <span className={config.textColor}>{Math.round(det.confidence * 100)}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-sm text-slate-500">Cargando visualización XAI...</span>
                )}
              </div>
            </div>

          </div>
        ) : (
          /* Single Overlay Mode */
          <div className="flex flex-col gap-2 max-w-2xl mx-auto">
            <span className="text-[11px] text-slate-400 uppercase font-bold tracking-wider text-center flex items-center justify-center gap-1.5">
              {activeFilter !== 'clahe' ? <Flame className="w-3.5 h-3.5 text-red-500" /> : <Sparkles className="w-3.5 h-3.5 text-teal-400" />}
              Superposición Inteligente CDSS ({activeFilter.toUpperCase()})
            </span>
            <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black aspect-square flex items-center justify-center">
              {getDisplayImage() ? (
                <div className="relative max-h-full max-w-full aspect-square w-full h-full flex items-center justify-center">
                  <img
                    src={getDisplayImage()}
                    alt="Radiografía Procesada"
                    className="max-h-full max-w-full object-contain select-none pointer-events-none"
                  />

                  {showOverlays && detections.map((det, idx) => {
                    const box = det.box_normalized;
                    const config = CLASS_CONFIGS[det.class_id] || {
                      label: det.class_name,
                      borderColor: "border-teal-500",
                      textColor: "text-teal-500",
                      bgColor: "bg-teal-500/10",
                      colorHex: "#0D9488"
                    };

                    const isHovered = hoveredBox === idx;

                    return (
                      <div
                        key={idx}
                        onMouseEnter={() => setHoveredBox(idx)}
                        onMouseLeave={() => setHoveredBox(null)}
                        className={`absolute border-2 ${config.borderColor} ${config.bgColor} cursor-pointer rounded transition-all duration-150 hover:border-white hover:z-20`}
                        style={{
                          top: `${box.y_min * 100}%`,
                          left: `${box.x_min * 100}%`,
                          width: `${(box.x_max - box.x_min) * 100}%`,
                          height: `${(box.y_max - box.y_min) * 100}%`,
                        }}
                      >
                        <div 
                          className={`absolute -top-6 left-0 bg-slate-900 border border-slate-700 text-[10px] font-bold px-1.5 py-0.5 rounded shadow whitespace-nowrap z-10 flex items-center gap-1 transition-opacity ${
                            isHovered ? 'opacity-100' : 'opacity-85'
                          }`}
                        >
                          <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: config.colorHex }}></span>
                          <span className="text-white">{config.label}</span>
                          <span className={config.textColor}>{Math.round(det.confidence * 100)}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <span className="text-sm text-slate-500">Cargando diagnóstico...</span>
              )}
            </div>
          </div>
        )}

        {/* Thermal attention scale legend for XAI maps */}
        {activeFilter !== 'clahe' && (
          <div className="flex items-center justify-center gap-5 mt-4 py-2 px-4 bg-slate-900/60 rounded-xl border border-slate-800/80 max-w-md mx-auto text-[11px] shadow-sm animate-fade-in">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[9px]">Atención Neural AI:</span>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-blue-600 rounded-full shadow shadow-blue-500/20"></span>
              <span className="text-slate-400 font-medium">Bajo interés</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full shadow shadow-emerald-500/20"></span>
              <span className="text-slate-400 font-medium">Fondo</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-yellow-500 rounded-full shadow shadow-yellow-500/20"></span>
              <span className="text-slate-400 font-medium">Enfoque medio</span>
            </div>
            <div className="flex items-center gap-1.5 text-red-400 animate-pulse">
              <span className="w-2.5 h-2.5 bg-red-600 rounded-full shadow shadow-red-500/30"></span>
              <span className="font-bold">Foco crítico (Patología)</span>
            </div>
          </div>
        )}
      </div>

      {/* Detections Legend and Detail list */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        {Object.entries(CLASS_CONFIGS).map(([key, value]) => {
          const count = detections.filter(d => d.class_id === parseInt(key)).length;
          return (
            <div 
              key={key} 
              className={`p-3 rounded-xl border bg-medical-panel transition-all ${
                count > 0 ? 'border-slate-700 shadow-md shadow-black/20' : 'border-slate-800/60 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {value.label}
                </span>
                <span className={`inline-flex px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  count > 0 ? `${value.bgColor} ${value.textColor}` : 'bg-slate-800 text-slate-600'
                }`}>
                  {count} {count === 1 ? 'det.' : 'dets.'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded border inline-block" style={{ borderColor: value.colorHex, backgroundColor: `${value.colorHex}22` }}></span>
                <span className="text-[11px] text-slate-300 font-medium">
                  {count > 0 ? `Área prom: ${Math.round(
                    detections
                      .filter(d => d.class_id === parseInt(key))
                      .reduce((acc, d) => acc + d.area_pixels, 0) / count
                  )} px²` : 'Ninguno detectado'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      
    </div>
  );
}
