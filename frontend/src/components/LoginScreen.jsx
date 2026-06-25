import React, { useState } from 'react';
import { Lock, Mail, HeartPulse, ShieldCheck, UserRound, Users } from 'lucide-react';

const USERS = [
  { email: 'admin@clinica.com', password: 'admin123', role: 'Administrador', name: 'Administrador' },
  { email: 'dr.garcia@clinica.com', password: 'dental123', role: 'Odontólogo', name: 'Dr. García' },
];

export default function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('dr.garcia@clinica.com');
  const [password, setPassword] = useState('dental123');
  const [role, setRole] = useState('Odontólogo');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loginAs = (user) => {
    setEmail(user.email);
    setPassword(user.password);
    setRole(user.role);
    onLogin({ name: user.name, role: user.role, email: user.email });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    await new Promise((resolve) => setTimeout(resolve, 450));

    const user = USERS.find(
      (item) => item.email === email.trim().toLowerCase()
        && item.password === password
        && item.role === role
    );

    if (user) {
      onLogin({ name: user.name, role: user.role, email: user.email });
    } else {
      setError('Credenciales incorrectas o rol no coincide. Verifica tus datos.');
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F19] text-slate-100 select-none">
      <header className="w-full bg-[#111827] border-b border-medical-border px-6 py-4 flex items-center gap-3 shadow-lg shadow-black/10">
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
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-[#161D30] border border-[#243150] rounded-2xl p-8 flex flex-col gap-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="w-14 h-14 rounded-xl bg-teal-950/60 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <Lock className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Acceso al Sistema</h2>
              <p className="text-xs text-slate-500 mt-0.5">Ingreso local para demostración clínica</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Correo institucional
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 pointer-events-none" />
                <input
                  type="email"
                  required
                  placeholder="dr.apellido@clinica.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#0B0F19] border border-[#243150] rounded-lg pl-9 pr-3 py-2.5 text-sm text-slate-200 placeholder-slate-700 focus:outline-none focus:border-teal-600 transition-colors"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 pointer-events-none" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#0B0F19] border border-[#243150] rounded-lg pl-9 pr-3 py-2.5 text-sm text-slate-200 placeholder-slate-700 focus:outline-none focus:border-teal-600 transition-colors"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Rol clínico
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['Odontólogo', 'Administrador'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setRole(item)}
                    className={`flex flex-col items-center gap-1.5 py-2.5 rounded-lg border text-xs font-semibold transition-all ${
                      role === item
                        ? 'border-teal-600 bg-teal-950/20 text-teal-400'
                        : 'border-[#243150] bg-[#0B0F19] text-slate-500 hover:border-slate-600'
                    }`}
                  >
                    {item === 'Odontólogo'
                      ? <UserRound className="w-4 h-4" />
                      : <Users className="w-4 h-4" />
                    }
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-400 bg-red-950/30 border border-red-900/40 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-teal-700 hover:bg-teal-600 disabled:opacity-60 text-white text-sm font-bold rounded-lg transition-colors"
            >
              {loading ? 'Verificando...' : 'Iniciar sesión'}
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => loginAs(USERS[1])}
              className="py-2 rounded-lg border border-[#243150] text-[11px] text-slate-400 hover:text-teal-300 hover:border-teal-700 transition-colors"
            >
              Entrar como odontólogo
            </button>
            <button
              type="button"
              onClick={() => loginAs(USERS[0])}
              className="py-2 rounded-lg border border-[#243150] text-[11px] text-slate-400 hover:text-teal-300 hover:border-teal-700 transition-colors"
            >
              Entrar como admin
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 text-[10px] text-slate-600 border-t border-[#1e293b] pt-4">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Sesión local de demostración</span>
          </div>
        </div>
      </main>

      <footer className="w-full bg-[#090D16] border-t border-[#243150] px-6 py-3.5 text-center text-[10px] text-slate-500">
        © 2026 DentalAI CDSS · Desarrollado para clínicas odontológicas digitales.
      </footer>
    </div>
  );
}
