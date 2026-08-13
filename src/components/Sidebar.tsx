import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, BookOpen, Target, Users, Upload, Bot, User, Sparkles, BarChart3 } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/reports', label: 'Relatórios & Gráficos', icon: BarChart3 },
    { to: '/books', label: 'Biblioteca de Livros', icon: BookOpen },
    { to: '/groups', label: 'Clubes de Leitura', icon: Users, badge: 'Privado' },
    { to: '/goals', label: 'Metas de Leitura', icon: Target },
    { to: '/upload', label: 'Fazer Upload PDF', icon: Upload },
    { to: '/chat', label: 'Chat IA nos Livros', icon: Bot, badge: 'IA' },
    { to: '/profile', label: 'Meu Perfil', icon: User },
  ];

  return (
    <aside className="w-64 shrink-0 hidden md:flex flex-col justify-between py-6 px-4 border-r border-white/10 bg-[#0c0e14] fixed left-0 top-16 bottom-0 h-[calc(100vh-64px)] z-30 overflow-y-auto">
      
      {/* NAVIGATION MENU ITEMS */}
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
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                  item.badge === 'Privado'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                }`}>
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
