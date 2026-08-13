import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, BookOpen, Target, Users, Upload, User, BarChart3 } from 'lucide-react';

export const MobileNav: React.FC = () => {
  const items = [
    { to: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
    { to: '/books', label: 'Livros', icon: BookOpen },
    { to: '/groups', label: 'Clubes', icon: Users },
    { to: '/goals', label: 'Metas', icon: Target },
    { to: '/reports', label: 'Relatórios', icon: BarChart3 },
    { to: '/upload', label: 'Upload', icon: Upload, isHighlight: true },
    { to: '/profile', label: 'Perfil', icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-[#0c0e14]/95 backdrop-blur-lg border-t border-white/10 px-2 py-2 flex items-center justify-around">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 transition-all ${
                item.isHighlight
                  ? 'text-black font-bold'
                  : isActive
                  ? 'text-amber-400 font-semibold'
                  : 'text-gray-400 hover:text-gray-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {item.isHighlight ? (
                  <div className="w-9 h-9 -mt-4 rounded-full bg-gradient-to-r from-amber-500 to-amber-400 flex items-center justify-center shadow-lg shadow-amber-500/30 border-2 border-[#0c0e14]">
                    <Icon className="w-4 h-4 text-black" />
                  </div>
                ) : (
                  <Icon className={`w-4.5 h-4.5 ${isActive ? 'text-amber-400' : 'text-gray-400'}`} />
                )}
                <span className={`text-[9px] ${item.isHighlight ? 'text-amber-400 font-bold mt-0.5' : ''}`}>
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
};
