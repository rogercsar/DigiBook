import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, BookOpen, Upload, Bot, User } from 'lucide-react';

export const MobileNav: React.FC = () => {
  const items = [
    { to: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
    { to: '/books', label: 'Livros', icon: BookOpen },
    { to: '/upload', label: 'Upload', icon: Upload, isHighlight: true },
    { to: '/chat', label: 'Chat IA', icon: Bot },
    { to: '/profile', label: 'Perfil', icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-[#0c0e14]/95 backdrop-blur-lg border-t border-white/10 px-3 py-2 flex items-center justify-around">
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
                  <div className="w-10 h-10 -mt-5 rounded-full bg-gradient-to-r from-amber-500 to-amber-400 flex items-center justify-center shadow-lg shadow-amber-500/30 border-2 border-[#0c0e14]">
                    <Icon className="w-5 h-5 text-black" />
                  </div>
                ) : (
                  <Icon className={`w-5 h-5 ${isActive ? 'text-amber-400' : 'text-gray-400'}`} />
                )}
                <span className={`text-[10px] ${item.isHighlight ? 'text-amber-400 font-bold mt-0.5' : ''}`}>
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
