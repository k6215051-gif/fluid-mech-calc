import React, { useState } from 'react';

type ObstacleShape = 'cylinder' | 'airfoil' | 'wedge';

export const HeleShawDiagram: React.FC = () => {
  const [shape, setShape] = useState<ObstacleShape>('cylinder');

  return (
    <div className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#263238]">
            Interactive Hele-Shaw Streamline Schematic
          </h3>
          <p className="text-xs text-[#718096]">
            Select an obstacle geometry to observe 2D potential-flow streamline analogy (educational schematic)
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-[#E9E3D7] bg-[#FAF9F6] p-1">
          {(
            [
              { id: 'cylinder', label: 'Circular Cylinder' },
              { id: 'airfoil', label: 'Symmetrical Airfoil' },
              { id: 'wedge', label: 'Blunt Wedge' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setShape(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                shape === item.id
                  ? 'bg-[#F4E8C8] text-[#263238] ring-1 ring-[#B58A3A]/50'
                  : 'text-[#718096] hover:text-[#263238]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E9E3D7] bg-[#FAF9F6] p-4">
        <svg
          viewBox="0 0 760 320"
          className="h-auto w-full"
          role="img"
          aria-label={`Hele-Shaw flow visualization around ${shape}`}
        >
          {/* Parallel Glass Plate Frame */}
          <rect
            x="30"
            y="24"
            width="700"
            height="272"
            rx="14"
            fill="#FFFFFF"
            stroke="#E9E3D7"
            strokeWidth="2"
          />

          {/* Inlet Dye Injector Manifold */}
          <rect
            x="48"
            y="48"
            width="18"
            height="224"
            rx="4"
            fill="#F4E8C8"
            stroke="#B58A3A"
            strokeWidth="1.5"
          />
          <text x="57" y="40" textAnchor="middle" fontSize="10" fill="#8F6A26" fontWeight="600">
            Dye Ports
          </text>

          {/* Outlet Sink */}
          <rect
            x="694"
            y="48"
            width="14"
            height="224"
            rx="4"
            fill="#FAF9F6"
            stroke="#718096"
            strokeWidth="1.2"
          />
          <text x="701" y="40" textAnchor="middle" fontSize="10" fill="#718096" fontWeight="600">
            Drain
          </text>

          {/* Streamlines depending on obstacle */}
          {shape === 'cylinder' && (
            <>
              <path d="M 66 72 C 200 72, 260 66, 380 58 C 500 66, 560 72, 694 72" fill="none" stroke="#36856B" strokeWidth="2" />
              <path d="M 66 100 C 210 100, 290 90, 380 80 C 470 90, 550 100, 694 100" fill="none" stroke="#B58A3A" strokeWidth="2" />
              <path d="M 66 128 C 230 128, 305 112, 380 102 C 455 112, 530 128, 694 128" fill="none" stroke="#263238" strokeWidth="2" />
              {/* Center stagnation streamline */}
              <path d="M 66 160 L 328 160" fill="none" stroke="#B58A3A" strokeWidth="2" strokeDasharray="5 3" />
              <path d="M 432 160 L 694 160" fill="none" stroke="#B58A3A" strokeWidth="2" strokeDasharray="5 3" />
              <path d="M 66 192 C 230 192, 305 208, 380 218 C 455 208, 530 192, 694 192" fill="none" stroke="#263238" strokeWidth="2" />
              <path d="M 66 220 C 210 220, 290 230, 380 240 C 470 230, 550 220, 694 220" fill="none" stroke="#B58A3A" strokeWidth="2" />
              <path d="M 66 248 C 200 248, 260 254, 380 262 C 500 254, 560 248, 694 248" fill="none" stroke="#36856B" strokeWidth="2" />
              {/* Circular Cylinder */}
              <circle cx="380" cy="160" r="52" fill="#F4E8C8" stroke="#263238" strokeWidth="2.5" />
              <circle cx="328" cy="160" r="4" fill="#D49A35" />
              <text x="380" y="164" textAnchor="middle" fontSize="11" fill="#263238" fontWeight="700">
                Cylinder
              </text>
              <text x="282" y="150" textAnchor="end" fontSize="10" fill="#8F6A26" fontWeight="600">
                Stagnation Pt
              </text>
            </>
          )}

          {shape === 'airfoil' && (
            <>
              <path d="M 66 72 C 200 72, 270 68, 380 65 C 500 68, 560 72, 694 72" fill="none" stroke="#36856B" strokeWidth="2" />
              <path d="M 66 105 C 210 105, 275 95, 360 95 C 460 95, 540 105, 694 105" fill="none" stroke="#B58A3A" strokeWidth="2" />
              <path d="M 66 135 C 220 135, 265 118, 355 118 C 465 118, 535 138, 694 142" fill="none" stroke="#263238" strokeWidth="2" />
              <path d="M 66 160 L 260 160" fill="none" stroke="#B58A3A" strokeWidth="2" strokeDasharray="5 3" />
              <path d="M 505 160 L 694 160" fill="none" stroke="#B58A3A" strokeWidth="2" strokeDasharray="5 3" />
              <path d="M 66 185 C 220 185, 265 202, 355 202 C 465 202, 535 182, 694 178" fill="none" stroke="#263238" strokeWidth="2" />
              <path d="M 66 215 C 210 215, 275 225, 360 225 C 460 225, 540 215, 694 215" fill="none" stroke="#B58A3A" strokeWidth="2" />
              <path d="M 66 248 C 200 248, 270 252, 380 255 C 500 252, 560 248, 694 248" fill="none" stroke="#36856B" strokeWidth="2" />
              {/* Symmetrical NACA-style profile */}
              <path
                d="M 260 160 C 260 132, 330 124, 505 160 C 330 196, 260 188, 260 160 Z"
                fill="#F4E8C8"
                stroke="#263238"
                strokeWidth="2.5"
              />
              <circle cx="260" cy="160" r="4" fill="#D49A35" />
              <text x="365" y="164" textAnchor="middle" fontSize="11" fill="#263238" fontWeight="700">
                Airfoil Section
              </text>
            </>
          )}

          {shape === 'wedge' && (
            <>
              <path d="M 66 72 C 220 72, 300 62, 430 56 C 530 62, 590 72, 694 72" fill="none" stroke="#36856B" strokeWidth="2" />
              <path d="M 66 104 C 220 104, 310 92, 435 84 C 530 92, 580 104, 694 104" fill="none" stroke="#B58A3A" strokeWidth="2" />
              <path d="M 66 136 C 240 136, 330 116, 445 108 C 520 116, 560 136, 694 136" fill="none" stroke="#263238" strokeWidth="2" />
              <path d="M 66 160 L 290 160" fill="none" stroke="#B58A3A" strokeWidth="2" strokeDasharray="5 3" />
              <path d="M 445 160 L 694 160" fill="none" stroke="#B58A3A" strokeWidth="2" strokeDasharray="5 3" />
              <path d="M 66 184 C 240 184, 330 204, 445 212 C 520 204, 560 184, 694 184" fill="none" stroke="#263238" strokeWidth="2" />
              <path d="M 66 216 C 220 216, 310 228, 435 236 C 530 228, 580 216, 694 216" fill="none" stroke="#B58A3A" strokeWidth="2" />
              <path d="M 66 248 C 220 248, 300 258, 430 264 C 530 258, 590 248, 694 248" fill="none" stroke="#36856B" strokeWidth="2" />
              <polygon
                points="290,160 445,112 445,208"
                fill="#F4E8C8"
                stroke="#263238"
                strokeWidth="2.5"
              />
              <circle cx="290" cy="160" r="4" fill="#D49A35" />
              <text x="395" y="164" textAnchor="middle" fontSize="11" fill="#263238" fontWeight="700">
                Wedge
              </text>
            </>
          )}

          {/* Flow direction arrow */}
          <line x1="115" y1="284" x2="215" y2="284" stroke="#B58A3A" strokeWidth="2" />
          <polygon points="215,280 225,284 215,288" fill="#B58A3A" />
          <text x="165" y="276" textAnchor="middle" fontSize="10" fill="#8F6A26" fontWeight="600">
            Steady Uniform Inlet Flow (Gap h ≪ L)
          </text>
        </svg>
      </div>
    </div>
  );
};
