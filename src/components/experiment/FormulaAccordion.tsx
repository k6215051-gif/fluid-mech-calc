import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Sigma } from 'lucide-react';
import { FormulaStep } from '../../types/experiment';
import { MathFormula } from '../common/MathFormula';

interface FormulaAccordionProps {
  formulas: FormulaStep[];
}

export const FormulaAccordion: React.FC<FormulaAccordionProps> = ({ formulas }) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (formulas[0]) {
      initial[formulas[0].id] = true;
    }
    return initial;
  });

  const toggle = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    formulas.forEach((f) => {
      next[f.id] = true;
    });
    setExpandedIds(next);
  };

  const collapseAll = () => setExpandedIds({});

  if (formulas.length === 0) {
    return null;
  }

  return (
    <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4E8C8]/70 text-[#B58A3A]">
            <Sigma className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#263238]">
              Formula Breakdown & Step-by-Step Calculation
            </h3>
            <p className="text-xs text-[#718096]">
              Symbolic equations, variable definitions, SI units, substituted values, and final answers
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={expandAll}
            className="rounded-md border border-[#E9E3D7] bg-[#FAF9F6] px-2.5 py-1 font-medium text-[#263238] hover:bg-[#F4E8C8]/50"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="rounded-md border border-[#E9E3D7] bg-[#FAF9F6] px-2.5 py-1 font-medium text-[#718096] hover:text-[#263238]"
          >
            Collapse All
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {formulas.map((step) => {
          const isOpen = !!expandedIds[step.id];
          return (
            <div
              key={step.id}
              className="overflow-hidden rounded-lg border border-[#E9E3D7] bg-[#FAF9F6]/45 transition"
            >
              <button
                type="button"
                onClick={() => toggle(step.id)}
                className="flex w-full items-center justify-between gap-3 bg-white px-4 py-3 text-left transition hover:bg-[#FAF9F6]"
              >
                <div className="flex items-center gap-2.5">
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#B58A3A]" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#718096]" />
                  )}
                  <span className="text-sm font-semibold text-[#263238]">
                    {step.title}
                  </span>
                </div>
                <span className="rounded-md bg-[#F4E8C8]/75 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#263238] tabular-nums">
                  {step.finalValue} {step.unit !== 'dimensionless' ? step.unit : ''}
                </span>
              </button>

              {isOpen && (
                <div className="space-y-4 border-t border-[#E9E3D7] bg-[#FAF9F6]/60 px-4 py-4">
                  {/* Symbolic equation */}
                  <div>
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                      Governing Equation
                    </p>
                    <div className="rounded-lg border border-[#E9E3D7] bg-white px-4 py-2.5">
                      <MathFormula latex={step.equationLatex} displayMode />
                    </div>
                  </div>

                  {/* Variable definitions */}
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                      Variable Definitions & Units
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {step.variables.map((v) => (
                        <div
                          key={`${step.id}-${v.symbol}`}
                          className="flex items-center justify-between rounded-md border border-[#E9E3D7] bg-white px-3 py-2 text-xs"
                        >
                          <div className="min-w-0 pr-2">
                            <div className="flex items-center gap-1.5 font-semibold text-[#263238]">
                              <MathFormula latex={v.latexSymbol} />
                              <span className="truncate font-normal text-[#718096]">
                                — {v.description}
                              </span>
                            </div>
                          </div>
                          <div className="shrink-0 text-right font-mono tabular-nums">
                            {v.value && (
                              <span className="font-semibold text-[#263238]">
                                {v.value}{' '}
                              </span>
                            )}
                            <span className="text-[#718096]">{v.unit}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Substituted values */}
                  <div>
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                      Substituted Values
                    </p>
                    <div className="rounded-lg border border-[#E9E3D7] bg-white px-4 py-2.5">
                      <MathFormula latex={step.substitutedLatex} displayMode />
                    </div>
                  </div>

                  {/* Step-by-step arithmetic */}
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                      Step-by-Step Evaluation
                    </p>
                    <ol className="space-y-1.5 rounded-lg border border-[#E9E3D7] bg-white px-4 py-3 text-xs text-[#263238]">
                      {step.calculationSteps.map((line, idx) => (
                        <li key={idx} className="flex items-start gap-2 font-mono tabular-nums">
                          <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#F4E8C8] text-[10px] font-bold text-[#8F6A26]">
                            {idx + 1}
                          </span>
                          <span className="leading-relaxed">{line}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Final answer banner */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#B58A3A]/30 bg-[#F4E8C8]/45 px-4 py-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#8F6A26]">
                      Final Computed Value
                    </span>
                    <span className="font-mono text-sm font-bold text-[#263238] tabular-nums">
                      {step.finalValue}{' '}
                      <span className="text-xs font-medium text-[#718096]">
                        ({step.unit})
                      </span>
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
