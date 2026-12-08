import React, { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { FORMULA_LIBRARY } from '../registry/formulaLibrary';
import { ExperimentCategory } from '../types/experiment';
import { MathFormula } from '../components/common/MathFormula';
import { EmptyState } from '../components/common/EmptyState';

const CATEGORIES: Array<'All' | ExperimentCategory> = [
  'All',
  'Pipe Flow',
  'Flow Measurement',
  'Impact of Jet',
  'Machines',
  'Reference',
];

export const FormulaLibraryPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | ExperimentCategory>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FORMULA_LIBRARY.filter((entry) => {
      const catMatch = category === 'All' || entry.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.experimentName.toLowerCase().includes(q) ||
        entry.variables.toLowerCase().includes(q) ||
        entry.notes.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E9E3D7] pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#B58A3A]">
          Reference • Verified Manual Equations
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#263238]">
          Laboratory Formula Library
        </h1>
        <p className="mt-1 text-sm text-[#718096]">
          Searchable compendium of equations implemented in the calculation engine and Aerospace Fluid Mechanics Laboratory manual.
        </p>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E9E3D7] bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#718096]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by experiment, formula, variable (e.g., Venturi, Cd, Reynolds, 98066.5)..."
            className="w-full rounded-lg border border-[#E9E3D7] bg-[#FAF9F6] py-2 pl-9 pr-3 text-sm text-[#263238] placeholder:text-[#718096] focus:border-[#B58A3A] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? 'bg-[#F4E8C8] text-[#263238] ring-1 ring-[#B58A3A]'
                  : 'border border-[#E9E3D7] bg-[#FAF9F6] text-[#718096] hover:text-[#263238]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No matching formulas found"
          description="Try clearing your search query or selecting 'All' categories."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded bg-[#F4E8C8] px-2 py-0.5 text-[11px] font-semibold text-[#8F6A26]">
                  {item.experimentName}
                </span>
                <span className="text-[11px] font-medium text-[#718096]">
                  {item.category}
                </span>
              </div>

              <h3 className="mt-2.5 text-base font-bold text-[#263238]">
                {item.title}
              </h3>

              <div className="my-3 rounded-lg border border-[#E9E3D7] bg-[#FAF9F6] px-4 py-2.5">
                <MathFormula latex={item.latex} displayMode />
              </div>

              <div className="space-y-1.5 text-xs text-[#718096]">
                <p>
                  <strong className="text-[#263238]">Variables:</strong> {item.variables}
                </p>
                <p>
                  <strong className="text-[#263238]">Units:</strong> {item.units}
                </p>
                <p className="text-[11px] italic">{item.notes}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
