import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LayoutDashboard, BookOpen, Upload, Bot, User, Sparkles } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/books', label: 'Biblioteca de Livros', icon: BookOpen },
    { to: '/upload', label: 'Fazer Upload PDF', icon: Upload },
    { to: '/chat', label: 'Chat IA nos Livros', icon: Bot, badge: 'IA' },
    { to: '/profile', label: 'Meu Perfil', icon: User },
  ];

  return (
    <aside className="w-64 shrink-0 hidden md:flex flex-col gap-6 py-6 px-4 border-r border-white/10 bg-[#0c0e14] fixed left-0 top-16 bottom-0 h-[calc(100vh-64px)] z-30 overflow-y-auto">
      
      {/* BRAND LOGO HEADER AT TOP OF SIDEBAR */}
      <Link to="/dashboard" className="flex items-center gap-3 px-2 group">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 p-0.5 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
          <div className="w-full h-full bg-[#0b0d12] rounded-[10px] flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-amber-400" />
          </div>
        </div>
        <div className="flex flex-col">
          <span className="font-serif-title text-xl font-bold tracking-tight text-white flex items-center gap-1">
            Di<span className="text-amber-400">Book</span>
          </span>
          <span className="text-[10px] text-gray-400 -mt-1 font-light">Leitura PDF & IA</span>
        </div>
      </Link>

      <div className="h-px bg-white/10 my-1" />

      <div className="px-3">
        <span className="text-[10px] uppercase font-bold tracking-widest text-amber-500/80">
          Navegação Principal
        </span>
      </div>

      <nav className="flex flex-col gap-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold shadow-sm'
                    : 'text-gray-400 hover:text-gray-100 hover:bg-white/5'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* CONCEPTUAL BANNER CARD */}
      <div className="mt-auto p-4 rounded-2xl glass-panel border border-amber-500/20 bg-gradient-to-b from-amber-500/5 to-transparent flex flex-col gap-2">
        <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs">
          <Sparkles className="w-4 h-4" />
          <span>DiBook Algoritmo</span>
        </div>
        <p className="text-[11px] text-gray-400 leading-relaxed">
          Nossa inteligência artificial analisa páginas de PDF e responde perguntas específicas com citações diretas.
        </p>
      </div>

    </aside>
  );
};
