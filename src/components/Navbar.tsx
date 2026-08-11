import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Upload, LogOut } from 'lucide-react';
import type { UserProfile } from '../types';

interface NavbarProps {
  user: UserProfile | null;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ user, onLogout }) => {
  return (
    <header className="sticky top-0 z-40 w-full h-16 glass-panel border-b border-white/10 bg-[#0b0d12]/95 backdrop-blur-md px-4 sm:px-6 md:px-8 flex items-center justify-between transition-all">
      
      {/* LOGO */}
      <Link to="/dashboard" className="flex items-center gap-2.5 sm:gap-3 group">
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 p-0.5 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
          <div className="w-full h-full bg-[#0b0d12] rounded-[10px] flex items-center justify-center">
            <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
          </div>
        </div>
        <div className="flex flex-col">
          <span className="font-serif-title text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-1">
            Digi<span className="text-amber-400">Book</span>
          </span>
          <span className="text-[10px] text-gray-400 -mt-1 font-light hidden sm:inline">Leitura PDF & IA</span>
        </div>
      </Link>

      {/* QUICK ACTIONS & PROFILE */}
      <div className="flex items-center gap-2 sm:gap-4 ml-auto">
        
        <Link
          to="/upload"
          className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-amber-500 to-amber-600 text-black hover:from-amber-400 hover:to-amber-500 transition-all shadow-md shadow-amber-500/20"
        >
          <Upload className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-black" />
          <span className="hidden sm:inline">Upload PDF</span>
          <span className="sm:hidden">Upload</span>
        </Link>

        {/* USER PROFILE LINK & MENU */}
        {user ? (
          <div className="flex items-center gap-2 sm:gap-3 ml-1 sm:ml-2 pl-2 sm:pl-3 border-l border-white/10">
            <Link
              to="/profile"
              className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              title="Ver Meu Perfil"
            >
              <img
                src={user.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.full_name)}`}
                alt={user.full_name}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-amber-500/30 object-cover shadow-sm"
              />
              <div className="hidden lg:flex flex-col text-left">
                <span className="text-xs font-semibold text-gray-200 leading-tight">{user.full_name}</span>
                <span className="text-[10px] text-gray-400">{user.email}</span>
              </div>
            </Link>

            <button
              onClick={onLogout}
              title="Sair da plataforma"
              className="p-1.5 sm:p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="text-xs font-medium text-amber-400 hover:text-amber-300 ml-2"
          >
            Entrar
          </Link>
        )}
      </div>

    </header>
  );
};
