import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color?: 'amber' | 'indigo' | 'emerald' | 'cyan' | 'purple';
  trend?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'amber',
  trend,
}) => {
  const colorMap = {
    amber: {
      bg: 'from-amber-500/10 to-amber-500/5',
      border: 'border-amber-500/20',
      iconBg: 'bg-amber-500/10 text-amber-400',
    },
    indigo: {
      bg: 'from-indigo-500/10 to-indigo-500/5',
      border: 'border-indigo-500/20',
      iconBg: 'bg-indigo-500/10 text-indigo-400',
    },
    emerald: {
      bg: 'from-emerald-500/10 to-emerald-500/5',
      border: 'border-emerald-500/20',
      iconBg: 'bg-emerald-500/10 text-emerald-400',
    },
    cyan: {
      bg: 'from-cyan-500/10 to-cyan-500/5',
      border: 'border-cyan-500/20',
      iconBg: 'bg-cyan-500/10 text-cyan-400',
    },
    purple: {
      bg: 'from-purple-500/10 to-purple-500/5',
      border: 'border-purple-500/20',
      iconBg: 'bg-purple-500/10 text-purple-400',
    },
  };

  const current = colorMap[color];

  return (
    <div className={`p-5 rounded-2xl glass-panel bg-gradient-to-br ${current.bg} border ${current.border} glass-panel-hover flex flex-col justify-between gap-4`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{title}</span>
        <div className={`p-2.5 rounded-xl ${current.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="flex flex-col gap-0.5">
        <span className="font-serif-title text-3xl font-bold tracking-tight text-white">{value}</span>
        {subtitle && <span className="text-xs text-gray-400 font-light">{subtitle}</span>}
      </div>

      {trend && (
        <div className="text-[11px] font-medium text-emerald-400 flex items-center gap-1">
          <span>↑ {trend}</span>
          <span className="text-gray-500 font-normal">vs período anterior</span>
        </div>
      )}
    </div>
  );
};
