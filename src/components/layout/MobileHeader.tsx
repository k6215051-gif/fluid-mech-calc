import React from 'react';
import { Activity, Menu } from 'lucide-react';
import { Link } from 'react-router-dom';

interface MobileHeaderProps {
  onOpenMobile: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({ onOpenMobile }) => {
  return (
    <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-[#E9E3D7] bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
      <Link to="/" className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4E8C8] text-[#B58A3A] ring-1 ring-[#E9E3D7]">
          <Activity className="h-4 w-4" />
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[#B58A3A]">
            Aerospace Lab
          </p>
          <p className="text-sm font-bold leading-none text-[#263238]">
            Fluid Mechanics
          </p>
        </div>
      </Link>

      <button
        type="button"
        onClick={onOpenMobile}
        className="rounded-lg border border-[#E9E3D7] bg-[#FAF9F6] p-2 text-[#263238] hover:bg-[#F4E8C8]/50"
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </button>
    </header>
  );
};
