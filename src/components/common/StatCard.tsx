import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'default' | 'gold' | 'success' | 'warning';
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtitle,
  icon: Icon,
  tone = 'default',
}) => {
  const iconToneClasses = {
    default: 'bg-[#FAF9F6] text-[#263238] border-[#E9E3D7]',
    gold: 'bg-[#F4E8C8]/70 text-[#B58A3A] border-[#E9E3D7]',
    success: 'bg-[#36856B]/10 text-[#36856B] border-[#36856B]/20',
    warning: 'bg-[#D49A35]/12 text-[#D49A35] border-[#D49A35]/30',
  }[tone];

  return (
    <div className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card transition-all duration-200 hover:shadow-elevated">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#718096]">
            {label}
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-[#263238] tabular-nums">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs text-[#718096]">{subtitle}</p>
          )}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${iconToneClasses}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
};
