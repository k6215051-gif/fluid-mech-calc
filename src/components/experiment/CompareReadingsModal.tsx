import React from 'react';
import { Columns2, X } from 'lucide-react';
import { ExperimentDefinition, ObservationRecord } from '../../types/experiment';

interface CompareReadingsModalProps {
  open: boolean;
  experiment: ExperimentDefinition;
  observations: ObservationRecord[];
  onClose: () => void;
}

export const CompareReadingsModal: React.FC<CompareReadingsModalProps> = ({
  open,
  experiment,
  observations,
  onClose,
}) => {
  if (!open || observations.length === 0) return null;

  const allMetricKeys = observations[0]?.metrics ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263238]/40 p-4 backdrop-blur-[1px]">
      <div className="max-h-[88vh] w-full max-w-4xl overflow-hidden rounded-xl border border-[#E9E3D7] bg-white shadow-elevated flex flex-col">
        <div className="flex items-center justify-between border-b border-[#E9E3D7] bg-[#FAF9F6] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Columns2 className="h-5 w-5 text-[#B58A3A]" />
            <div>
              <h3 className="text-base font-semibold text-[#263238]">
                Compare Readings — {experiment.shortTitle}
              </h3>
              <p className="text-xs text-[#718096]">
                Side-by-side inputs and calculated parameters across {observations.length} runs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#718096] hover:bg-white hover:text-[#263238]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-5">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E9E3D7] bg-[#FAF9F6]">
                <th className="px-3 py-2.5 font-semibold text-[#718096]">Parameter</th>
                {observations.map((obs) => (
                  <th key={obs.id} className="px-3 py-2.5 font-semibold text-[#263238]">
                    {obs.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E3D7]">
              <tr>
                <td
                  colSpan={observations.length + 1}
                  className="bg-[#F4E8C8]/40 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8F6A26]"
                >
                  Observed Inputs
                </td>
              </tr>
              {experiment.fields
                .filter((f) => !f.isConstant)
                .map((f) => (
                  <tr key={f.key}>
                    <td className="px-3 py-2 font-medium text-[#718096]">
                      {f.label} ({f.symbol}, {f.unit})
                    </td>
                    {observations.map((obs) => (
                      <td
                        key={obs.id}
                        className="px-3 py-2 font-mono text-[#263238] tabular-nums"
                      >
                        {String(obs.inputs[f.key] ?? '—')}
                      </td>
                    ))}
                  </tr>
                ))}

              <tr>
                <td
                  colSpan={observations.length + 1}
                  className="bg-[#F4E8C8]/40 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8F6A26]"
                >
                  Calculated Outputs
                </td>
              </tr>
              {allMetricKeys.map((m) => (
                <tr key={m.key}>
                  <td className="px-3 py-2 font-medium text-[#718096]">
                    {m.label} ({m.symbol}{m.unit !== '—' ? `, ${m.unit}` : ''})
                  </td>
                  {observations.map((obs) => {
                    const match = obs.metrics.find((item) => item.key === m.key);
                    return (
                      <td
                        key={obs.id}
                        className="px-3 py-2 font-mono font-semibold text-[#263238] tabular-nums"
                      >
                        {match ? match.formattedValue : '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
