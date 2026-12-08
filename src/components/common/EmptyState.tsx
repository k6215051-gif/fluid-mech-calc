import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-[#E9E3D7] bg-[#FAF9F6]/70 ${
        compact ? 'px-4 py-7' : 'px-6 py-12'
      }`}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#F4E8C8]/70 text-[#B58A3A]">
        <Icon className="h-5 w-5" />
      </div>
      <h4 className="text-sm font-semibold text-[#263238]">{title}</h4>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#718096]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
