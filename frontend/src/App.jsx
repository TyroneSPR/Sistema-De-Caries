import React from 'react';
import Dashboard from './components/Dashboard';
import { ShieldCheck, HeartPulse, Activity } from 'lucide-react';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F19] text-slate-100 select-none">
      
      {/* Dental Clinic Clinical Header */}
      <header className="w-full bg-[#111827] border-b border-medical-border px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg shadow-black/10">
        
        {/* Title / Logo block */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-950 border border-teal-500/30 flex items-center justify-center text-teal-400">
            <HeartPulse className="w-6 h-6 animate-pulse" />
          </div>
          <div className="flex flex-col text-left">
            <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-1.5">
              Clínica Dental CDSS
              <span className="text-[10px] font-semibold bg-teal-900/40 text-teal-400 border border-teal-500/20 px-1.5 py-0.5 rounded-full">
                AI Vision v11
              </span>
            </h1>
            <span className="text-[11px] text-slate-400 font-medium">
              Sistema Inteligente de Soporte Diagnóstico para Radiología Oral
            </span>
          </div>
        </div>

        {/* Security / HIPAA Badge */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-950/20 border border-emerald-900/30 text-emerald-400 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Encriptación PACS de Grado Médico (SSL/TLS)</span>
          </div>
          <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-400">
            <Activity className="w-4 h-4 text-teal-400" />
            <span>GPU Server: LocalHost</span>
          </div>
        </div>
      </header>

      {/* Main App Workspace */}
      <main className="flex-1 flex flex-col">
        <Dashboard />
      </main>

      {/* HIPAA Compliance Footer */}
      <footer className="w-full bg-[#090D16] border-t border-medical-border px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] text-slate-500">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-teal-600"></span>
          <span>Cumplimiento Normativo HIPAA / GDPR - Anonimización Automática de Metadatos Activa</span>
        </div>
        <div>
          <span>© 2026 DentalAI CDSS. Desarrollado para Clínicas Odontológicas Digitales de Alta Precisión.</span>
        </div>
      </footer>
      
    </div>
  );
}
