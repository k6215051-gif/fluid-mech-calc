import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  Droplets,
  FileText,
  Gauge,
  History,
  LayoutDashboard,
  Settings,
  Sliders,
  Waves,
  Wind,
  X,
} from 'lucide-react';

interface NavItem {
  label: string;
  to: string;
}

interface NavGroup {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items?: NavItem[];
  to?: string;
}

const NAV_STRUCTURE: NavGroup[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    to: '/',
  },
  {
    id: 'pipe-flow',
    label: 'Pipe Flow',
    icon: Droplets,
    items: [
      { label: 'Major Losses', to: '/experiments/major-losses' },
      { label: 'Minor Losses', to: '/experiments/minor-losses' },
    ],
  },
  {
    id: 'flow-measurement',
    label: 'Flow Measurement',
    icon: Gauge,
    items: [
      { label: 'Venturimeter', to: '/experiments/venturimeter' },
      { label: 'Orifice Meter', to: '/experiments/orifice-meter' },
      { label: 'Flow Nozzle', to: '/experiments/flow-nozzle' },
      { label: 'V-Notch', to: '/experiments/v-notch' },
      { label: 'Rectangular Notch', to: '/experiments/rectangular-notch' },
    ],
  },
  {
    id: 'impact-of-jet',
    label: 'Impact of Jet',
    icon: Waves,
    items: [
      { label: 'Flat Vane', to: '/experiments/impact-flat-vane' },
      { label: 'Inclined Vane', to: '/experiments/impact-inclined-vane' },
      { label: 'Hemispherical Vane', to: '/experiments/impact-hemispherical-vane' },
    ],
  },
  {
    id: 'machines',
    label: 'Machines',
    icon: Wind,
    items: [
      { label: 'Single-Stage Centrifugal Pump', to: '/experiments/single-stage-pump' },
      { label: 'Multi-Stage Pump', to: '/experiments/multi-stage-pump' },
      { label: 'Reciprocating Pump', to: '/experiments/reciprocating-pump' },
      { label: 'Two-Stage Air Compressor', to: '/experiments/two-stage-compressor' },
      { label: 'Centrifugal Air Blower', to: '/experiments/centrifugal-blower' },
    ],
  },
  {
    id: 'demonstrations',
    label: 'Demonstrations',
    icon: Compass,
    items: [{ label: 'Hele-Shaw', to: '/demonstrations/hele-shaw' }],
  },
  {
    id: 'reference',
    label: 'Reference',
    icon: BookOpen,
    items: [
      { label: 'Reynolds Number Calculator', to: '/reference/reynolds-number' },
      { label: 'Formula Library', to: '/reference/formula-library' },
    ],
  },
  {
    id: 'observation-history',
    label: 'Observation History',
    icon: History,
    to: '/observations',
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: FileText,
    to: '/reports',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    to: '/settings',
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    'pipe-flow': true,
    'flow-measurement': true,
    'impact-of-jet': true,
    machines: true,
    demonstrations: true,
    reference: true,
  });

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const navContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-[#E9E3D7] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F4E8C8] text-[#B58A3A] ring-1 ring-[#E9E3D7]">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#B58A3A]">
              Aerospace Lab
            </p>
            <h1 className="text-sm font-bold leading-tight text-[#263238]">
              Fluid Mechanics
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-[#718096] hover:bg-[#FAF9F6] lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_STRUCTURE.map((group) => {
          const Icon = group.icon;
          if (group.to) {
            return (
              <NavLink
                key={group.id}
                to={group.to}
                end={group.to === '/'}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#F4E8C8]/80 text-[#263238] ring-1 ring-[#B58A3A]/30'
                      : 'text-[#263238]/85 hover:bg-[#FAF9F6]'
                  }`
                }
              >
                <Icon className="h-4 w-4 text-[#B58A3A]" />
                <span>{group.label}</span>
              </NavLink>
            );
          }

          const isOpen = !!openGroups[group.id];
          return (
            <div key={group.id} className="pt-1">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#718096] transition hover:bg-[#FAF9F6] hover:text-[#263238]"
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5 text-[#B58A3A]" />
                  {group.label}
                </span>
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>

              {isOpen && group.items && (
                <div className="mt-0.5 space-y-0.5 border-l border-[#E9E3D7] pl-3 ml-4">
                  {group.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        `block rounded-md px-2.5 py-1.5 text-[13px] transition ${
                          isActive
                            ? 'bg-[#F4E8C8]/75 font-semibold text-[#263238] border-l-2 border-[#B58A3A] -ml-[1px]'
                            : 'text-[#718096] hover:bg-[#FAF9F6] hover:text-[#263238]'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer badge */}
      <div className="border-t border-[#E9E3D7] bg-[#FAF9F6] px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-[#718096]">
          <Sliders className="h-3.5 w-3.5 text-[#B58A3A]" />
          <span>B.Tech Aerospace • SI Precision (4 sf)</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop permanent sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-72 lg:border-r lg:border-[#E9E3D7]">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#263238]/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-[#E9E3D7] bg-white shadow-elevated">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
