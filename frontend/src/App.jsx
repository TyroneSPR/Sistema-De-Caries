import React, { useEffect, useState } from 'react';
import Dashboard from './components/Dashboard';
import LoginScreen from './components/LoginScreen';
import { HeartPulse, Activity, LogOut, UserRound } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState(() => {
    const stored = window.sessionStorage.getItem('dental_cdss_user');
    if (!stored) return null;

    try {
      return JSON.parse(stored);
    } catch {
      window.sessionStorage.removeItem('dental_cdss_user');
      return null;
    }
  });

  useEffect(() => {
    if (user) {
      window.sessionStorage.setItem('dental_cdss_user', JSON.stringify(user));
    } else {
      window.sessionStorage.removeItem('dental_cdss_user');
    }
  }, [user]);

  const handleLogin = (userData) => setUser(userData);
  const handleLogout = () => setUser(null);

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F19] text-slate-100 select-none">
      
      <header className="w-full bg-[#111827] border-b border-medical-border px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg shadow-black/10">
        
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

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3">
          <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-400">
            <Activity className="w-4 h-4 text-teal-400" />
            <span>Modo demo asistido</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1e293b] border border-[#243150] text-xs text-slate-300">
            <UserRound className="w-4 h-4 text-teal-400" />
            <span className="font-semibold">{user.name}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-500">{user.role}</span>
          </div>
          <button
            onClick={handleLogout}
            title="Cerrar sesión"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#243150] text-slate-400 hover:text-red-400 hover:border-red-900/50 text-xs font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <Dashboard />
      </main>

      <footer className="w-full bg-[#090D16] border-t border-medical-border px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] text-slate-500">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-teal-600"></span>
          <span>Sistema de soporte clínico asistido; requiere validación profesional del odontólogo.</span>
        </div>
        <div>
          <span>© 2026 DentalAI CDSS. Desarrollado para Clínicas Odontológicas Digitales de Alta Precisión.</span>
        </div>
      </footer>
      
    </div>
  );
}
