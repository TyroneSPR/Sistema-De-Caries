import React, { useState, useEffect } from 'react';
import { Copy, Check, FileText, Printer, ShieldAlert } from 'lucide-react';

export default function ReportGenerator({ metadata, detections }) {
  const [dentistName, setDentistName] = useState('Dr. Alejandro Rossi');
  const [customNotes, setCustomNotes] = useState('');
  const [copied, setCopied] = useState(false);
  const [reportText, setReportText] = useState('');

  // Auto-generate clinical text based on findings
  useEffect(() => {
    const dateStr = new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const cariesIncipientes = detections.filter(d => d.class_id === 0);
    const cariesProfundas = detections.filter(d => d.class_id === 1);
    const conductosPrevios = detections.filter(d => d.class_id === 2);
    const perdidasOseas = detections.filter(d => d.class_id === 3);

    let texto = `===========================================================
INFORME DE SOPORTE A LA TOMA DE DECISIONES CLÍNICAS (CDSS-IA)
===========================================================
Fecha de Análisis: ${dateStr}
Odontólogo Tratante: ${dentistName}
Tipo de Entrada: ${metadata.is_dicom ? 'Archivo Médico DICOM (.dcm)' : 'Imagen Digital Estandarizada'}
ID del Paciente: ${metadata.patient_id || 'N/A'}
Nombre en Ficha: ${metadata.patient_name || 'Importación Externa'}
Modalidad / Sensor: ${metadata.modality || 'DX (Radiografía Digital)'}
Fabricante de Equipo: ${metadata.manufacturer || 'N/A'}
-----------------------------------------------------------

RESUMEN DE HALLAZGOS POR ASISTENTE DE VISIÓN ARTIFICIAL (YOLOv11):
Total de anormalidades/patologías identificadas: ${detections.length}

DETALLE CLÍNICO DE LAS DETECCIONES:
`;

    if (cariesIncipientes.length > 0) {
      texto += `- Caries Incipiente (${cariesIncipientes.length} detección/es):
  Se observan zonas radio-lúcidas tenues confinadas al esmalte dental (posible caries interproximal u oclusal inicial). Se recomienda terapia de remineralización con flúor tópico de alta concentración, sellantes de fosas y fisuras, y control radiográfico a los 6 meses para evaluar progresión o detención.
\n`;
    }

    if (cariesProfundas.length > 0) {
      texto += `- Caries Profunda (${cariesProfundas.length} detección/es):
  Zonas radio-lúcidas marcadas con invasión de dentina y proximidad crítica a la cámara pulpar. Existe riesgo de compromiso pulpar. Se recomienda evaluación de vitalidad pulpar (pruebas térmicas/eléctricas) y posterior remoción de tejido cariado con restauración directa o terapia endodóntica según sintomatología.
\n`;
    }

    if (conductosPrevios.length > 0) {
      texto += `- Tratamiento de Conducto Previo (${conductosPrevios.length} detección/es):
  Zonas radio-opacas lineales consistentes con material de obturación de conductos radiculares (gutta-percha) y/o restauración protésica coronal (perno/corona). Se observa obturación apical adecuada en apariencia. Requiere evaluación clínica de hermeticidad y ausencia de lesiones periapicales secundarias.
\n`;
    }

    if (perdidasOseas.length > 0) {
      texto += `- Pérdida Ósea Alveolar (${perdidasOseas.length} detección/es):
  Reducción del nivel de la cresta ósea alveolar (pérdida ósea vertical/horizontal) respecto a la línea amelo-cementaria. Signo compatible con periodontitis. Se sugiere sondaje periodontal completo (PSR), raspado y alisado radicular, e higiene oral reforzada.
\n`;
    }

    if (detections.length === 0) {
      texto += `No se detectaron caries evidentes ni anormalidades óseas bajo los parámetros de confianza de la IA. Control de rutina habitual.\n\n`;
    }

    if (customNotes) {
      texto += `NOTAS DEL ODONTÓLOGO COMPLEMENTARIAS:\n${customNotes}\n\n`;
    }

    texto += `-----------------------------------------------------------
DESCARGO DE RESPONSABILIDAD CDSS:
Este reporte es generado mediante algoritmos de Inteligencia Artificial para el pre-análisis visual y no sustituye el criterio diagnóstico definitivo, clínico y presencial del Odontólogo titulado responsable del tratamiento.
===========================================================`;

    setReportText(texto);
  }, [metadata, detections, dentistName, customNotes]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Error al copiar informe: ', err);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Reporte Dental CDSS - ${metadata.patient_id || 'Paciente'}</title>
          <style>
            body { font-family: monospace; white-space: pre-wrap; padding: 40px; background-color: white; color: black; line-height: 1.4; }
          </style>
        </head>
        <body>${reportText}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <div className="bg-medical-panel rounded-xl border border-medical-border p-5 flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b border-medical-border pb-3 justify-between">
        <div className="flex items-center gap-2">
          <FileText className="text-teal-400 w-5 h-5" />
          <h3 className="font-semibold text-slate-200 text-sm">Reporte Clínico CDSS</h3>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-md text-xs font-semibold transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copiado' : 'Copiar Texto'}
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1 px-3 py-1.5 bg-teal-800 hover:bg-teal-700 text-white rounded-md text-xs font-semibold transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir
          </button>
        </div>
      </div>

      {/* Inputs for clinical custom headers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase font-bold text-slate-400">Odontólogo a Cargo</label>
          <input
            type="text"
            value={dentistName}
            onChange={(e) => setDentistName(e.target.value)}
            className="bg-medical-bg border border-medical-border rounded px-3 py-1.5 text-xs text-slate-200 outline-none focus:border-teal-500"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase font-bold text-slate-400">Filtro de Anotaciones Complementarias</label>
          <input
            type="text"
            placeholder="Ej: Piezas 14, 15 comprometidas..."
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
            className="bg-medical-bg border border-medical-border rounded px-3 py-1.5 text-xs text-slate-200 outline-none focus:border-teal-500"
          />
        </div>
      </div>

      {/* Report Raw Text output */}
      <div className="relative">
        <textarea
          readOnly
          value={reportText}
          rows={16}
          className="w-full bg-[#030712] border border-medical-border rounded-lg p-3 text-xs font-mono text-emerald-400 outline-none resize-none leading-relaxed select-text"
        />
      </div>

      {/* Safe Practice Banner */}
      <div className="flex gap-2 p-3 bg-red-950/20 border border-red-900/30 rounded-lg">
        <ShieldAlert className="text-red-400 w-5 h-5 shrink-0" />
        <p className="text-[10.5px] text-red-300 leading-normal">
          <strong>Aviso de seguridad médica (CDSS):</strong> Este informe automatizado asiste en la pre-detección. Es obligatorio correlacionar los hallazgos por visión computacional con exámenes clínicos intraorales y sintomatología del paciente.
        </p>
      </div>
    </div>
  );
}
