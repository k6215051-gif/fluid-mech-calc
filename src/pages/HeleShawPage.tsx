import React, { useEffect } from 'react';
import { Compass, Eye, Layers, Sparkles } from 'lucide-react';
import { recordRecentExperiment } from '../storage/labStorage';
import { HeleShawDiagram } from '../components/heleShaw/HeleShawDiagram';
import { MathFormula } from '../components/common/MathFormula';

export const HeleShawPage: React.FC = () => {
  useEffect(() => {
    recordRecentExperiment('hele-shaw');
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#E9E3D7] pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#F4E8C8] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#8F6A26]">
            EXP 08
          </span>
          <span className="text-xs font-medium uppercase tracking-wider text-[#718096]">
            Demonstrations • Flow Visualization Only
          </span>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#263238]">
          Hele-Shaw Flow Visualization Apparatus
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-[#718096]">
          Qualitative demonstration of two-dimensional potential-flow streamlines using creeping viscous flow between closely spaced parallel glass plates. No numerical lab calculation is required for this demonstration module.
        </p>
      </div>

      {/* Interactive Educational Diagram */}
      <HeleShawDiagram />

      {/* Three Educational Cards */}
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4E8C8]/75 text-[#B58A3A]">
              <Layers className="h-4 w-4" />
            </div>
            <h2 className="text-base font-semibold text-[#263238]">
              Apparatus Description
            </h2>
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-[#718096]">
            <li>
              <strong className="text-[#263238]">Parallel Plate Cell:</strong> Two optically flat glass plates separated by a very small uniform gap (<MathFormula latex="h \approx 0.5\text{–}1.5\text{ mm}" />), bolted with precision spacers.
            </li>
            <li>
              <strong className="text-[#263238]">Constant-Head Supply & Sink:</strong> Overhead water reservoir maintains steady, low-Reynolds-number laminar flow from the inlet header to the drain outlet.
            </li>
            <li>
              <strong className="text-[#263238]">Dye Injection Manifold:</strong> Multiple fine hypodermic ports inject potassium permanganate or food-grade tracer dye uniformly across the inlet span.
            </li>
            <li>
              <strong className="text-[#263238]">Interchangeable Models:</strong> Thin rubber/acrylic templates (circular cylinder, symmetrical airfoil, wedge, source/sink inserts) clamped between the plates.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4E8C8]/75 text-[#B58A3A]">
              <Compass className="h-4 w-4" />
            </div>
            <h2 className="text-base font-semibold text-[#263238]">
              Working Principle
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-[#718096]">
            When fluid flows slowly through a narrow gap <MathFormula latex="h" /> much smaller than the obstacle dimension <MathFormula latex="L" /> (<MathFormula latex="Re_h \ll 1" />), convective inertia vanishes and viscous Poiseuille shear across the thickness balances the in-plane pressure gradient:
          </p>
          <div className="my-3 rounded-lg border border-[#E9E3D7] bg-[#FAF9F6] px-3 py-2">
            <MathFormula
              latex="\bar{\mathbf{u}} = -\frac{h^2}{12\mu}\nabla p = \nabla \phi"
              displayMode
            />
          </div>
          <p className="text-xs leading-relaxed text-[#718096]">
            Because the depth-averaged velocity vector <MathFormula latex="\bar{\mathbf{u}}" /> equals the gradient of a scalar potential <MathFormula latex="\phi = -(h^2/12\mu)p" /> and satisfies <MathFormula latex="\nabla^2\phi = 0" />, the observed streamlines match ideal 2D irrotational potential flow outside a thin wall boundary layer of order <MathFormula latex="h" />.
          </p>
        </section>

        <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4E8C8]/75 text-[#B58A3A]">
              <Eye className="h-4 w-4" />
            </div>
            <h2 className="text-base font-semibold text-[#263238]">
              Flow Visualization Observations
            </h2>
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-[#718096]">
            <li>
              <strong className="text-[#263238]">Fore–Aft Symmetry:</strong> Around a circular cylinder, dye streamlines curve symmetrically over both upstream and downstream halves without wake separation (d&apos;Alembert&apos;s paradox analogy).
            </li>
            <li>
              <strong className="text-[#263238]">Stagnation Points:</strong> The centerline dye filament slows and splits sharply at the leading-edge stagnation point and rejoins cleanly at the trailing stagnation point.
            </li>
            <li>
              <strong className="text-[#263238]">Streamtube Spacing:</strong> Narrower dye spacing over the cylinder shoulder visually indicates higher local flow velocity and lower static pressure.
            </li>
            <li className="flex items-start gap-1.5 rounded-lg border border-[#E9E3D7] bg-[#FAF9F6] p-2.5 text-[#263238]">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B58A3A]" />
              <span>
                Aerospace takeaway: Helped early aerodynamicists visualize streamlines around airfoils before high-speed wind tunnels and CFD.
              </span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
};
