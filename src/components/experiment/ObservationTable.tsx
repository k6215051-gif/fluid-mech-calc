import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Columns2,
  Download,
  Pencil,
  Plus,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { ExperimentDefinition, ObservationRecord } from '../../types/experiment';
import { EmptyState } from '../common/EmptyState';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface ObservationTableProps {
  experiment: ExperimentDefinition;
  observations: ObservationRecord[];
  onAddCurrent: () => void;
  onUpdateObservation: (id: string, updatedInputs: Record<string, number | string>, label: string) => void;
  onDeleteObservation: (id: string) => void;
  onClearAll: () => void;
  onExportCsv: () => void;
  onCompare: (selected: ObservationRecord[]) => void;
}

export const ObservationTable: React.FC<ObservationTableProps> = ({
  experiment,
  observations,
  onAddCurrent,
  onUpdateObservation,
  onDeleteObservation,
  onClearAll,
  onExportCsv,
  onCompare,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editInputs, setEditInputs] = useState<Record<string, number | string>>({});
  const [editLabel, setEditLabel] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const primaryInputs = experiment.fields.filter((f) => !f.isConstant);
  const sampleMetrics = observations[0]?.metrics.filter((m) => m.isPrimary) ?? [];

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const startEdit = (obs: ObservationRecord) => {
    setEditingId(obs.id);
    setEditInputs({ ...obs.inputs });
    setEditLabel(obs.label);
  };

  const saveEdit = (id: string) => {
    onUpdateObservation(id, editInputs, editLabel.trim() || 'Reading');
    setEditingId(null);
  };

  const selectedRecords = observations.filter((o) => selectedIds.includes(o.id));

  return (
    <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4E8C8]/70 text-[#B58A3A]">
            <Table2 className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#263238]">
              Observation Table ({observations.length})
            </h3>
            <p className="text-xs text-[#718096]">
              Saved to LocalStorage per experiment • Graphs update automatically
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAddCurrent}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B58A3A] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#8F6A26]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Current Reading
          </button>

          {selectedRecords.length >= 2 && (
            <button
              type="button"
              onClick={() => onCompare(selectedRecords)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#B58A3A] bg-[#F4E8C8]/60 px-3 py-1.5 text-xs font-semibold text-[#263238] transition hover:bg-[#F4E8C8]"
            >
              <Columns2 className="h-3.5 w-3.5 text-[#B58A3A]" />
              Compare ({selectedRecords.length})
            </button>
          )}

          {observations.length > 0 && (
            <>
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9E3D7] bg-white px-3 py-1.5 text-xs font-medium text-[#263238] transition hover:bg-[#FAF9F6]"
              >
                <Download className="h-3.5 w-3.5 text-[#B58A3A]" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9E3D7] bg-white px-3 py-1.5 text-xs font-medium text-[#718096] transition hover:border-[#D49A35]/50 hover:text-[#263238]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear History
              </button>
            </>
          )}
        </div>
      </div>

      {observations.length === 0 ? (
        <EmptyState
          icon={Table2}
          title="No saved observations yet"
          description="Enter your laboratory readings in the panel above and click 'Add Observation' to populate the table and calibration graphs."
          compact
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E9E3D7]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E9E3D7] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                <th className="px-3 py-2.5">Sel</th>
                <th className="px-3 py-2.5">Run</th>
                {primaryInputs.map((f) => (
                  <th key={f.key} className="whitespace-nowrap px-3 py-2.5">
                    {f.symbol} <span className="font-normal">({f.unit})</span>
                  </th>
                ))}
                {sampleMetrics.map((m) => (
                  <th
                    key={m.key}
                    className="whitespace-nowrap bg-[#F4E8C8]/35 px-3 py-2.5 text-[#263238]"
                  >
                    {m.symbol}{' '}
                    {m.unit !== '—' && (
                      <span className="font-normal text-[#718096]">({m.unit})</span>
                    )}
                  </th>
                ))}
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E3D7] bg-white">
              {observations.map((obs) => {
                const isEditing = editingId === obs.id;
                const hasWarning = obs.issues.some(
                  (i) => i.severity === 'warning' || i.severity === 'error'
                );

                return (
                  <tr
                    key={obs.id}
                    className="transition hover:bg-[#FAF9F6]/70"
                  >
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(obs.id)}
                        onChange={() => toggleSelect(obs.id)}
                        className="h-3.5 w-3.5 rounded border-[#E9E3D7] accent-[#B58A3A]"
                        aria-label={`Select ${obs.label}`}
                      />
                    </td>

                    <td className="whitespace-nowrap px-3 py-2.5 font-medium text-[#263238]">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          className="w-24 rounded border border-[#B58A3A] px-2 py-1 text-xs"
                        />
                      ) : (
                        <div>
                          <span>{obs.label}</span>
                          {obs.isPlaceholderDerived && (
                            <span className="ml-1.5 rounded bg-[#F4E8C8] px-1.5 py-0.5 text-[10px] font-medium text-[#8F6A26]">
                              Sample
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {primaryInputs.map((f) => (
                      <td
                        key={f.key}
                        className="whitespace-nowrap px-3 py-2.5 font-mono text-[#263238] tabular-nums"
                      >
                        {isEditing ? (
                          f.type === 'select' && f.options ? (
                            <select
                              value={String(editInputs[f.key] ?? '')}
                              onChange={(e) =>
                                setEditInputs((prev) => ({
                                  ...prev,
                                  [f.key]:
                                    typeof f.options?.[0]?.value === 'number'
                                      ? Number(e.target.value)
                                      : e.target.value,
                                }))
                              }
                              className="rounded border border-[#B58A3A] bg-white px-1.5 py-1 text-xs"
                            >
                              {f.options.map((opt) => (
                                <option key={String(opt.value)} value={String(opt.value)}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="number"
                              step="any"
                              value={editInputs[f.key] ?? ''}
                              onChange={(e) =>
                                setEditInputs((prev) => ({
                                  ...prev,
                                  [f.key]: e.target.value === '' ? '' : Number(e.target.value),
                                }))
                              }
                              className="w-20 rounded border border-[#B58A3A] px-1.5 py-1 font-mono text-xs"
                            />
                          )
                        ) : (
                          String(obs.inputs[f.key] ?? '—')
                        )}
                      </td>
                    ))}

                    {sampleMetrics.map((m) => {
                      const valMetric = obs.metrics.find((item) => item.key === m.key);
                      return (
                        <td
                          key={m.key}
                          className="whitespace-nowrap bg-[#FAF9F6]/50 px-3 py-2.5 font-mono font-semibold text-[#263238] tabular-nums"
                        >
                          {valMetric ? valMetric.formattedValue : '—'}
                        </td>
                      );
                    })}

                    <td className="whitespace-nowrap px-3 py-2.5">
                      {hasWarning ? (
                        <span
                          title={obs.issues.map((i) => i.message).join(' | ')}
                          className="inline-flex items-center gap-1 rounded-full bg-[#D49A35]/15 px-2 py-0.5 text-[11px] font-medium text-[#8F6A26]"
                        >
                          <AlertTriangle className="h-3 w-3 text-[#D49A35]" />
                          Attention
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#36856B]/12 px-2 py-0.5 text-[11px] font-medium text-[#36856B]">
                          <Check className="h-3 w-3" />
                          Valid
                        </span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => saveEdit(obs.id)}
                            className="rounded bg-[#36856B] p-1 text-white hover:opacity-90"
                            title="Save changes"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded border border-[#E9E3D7] bg-white p-1 text-[#718096] hover:text-[#263238]"
                            title="Cancel edit"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(obs)}
                            className="rounded p-1 text-[#718096] hover:bg-[#FAF9F6] hover:text-[#B58A3A]"
                            title="Edit reading"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedIds((prev) => prev.filter((item) => item !== obs.id));
                              onDeleteObservation(obs.id);
                            }}
                            className="rounded p-1 text-[#718096] hover:bg-[#FAF9F6] hover:text-[#B83B3B]"
                            title="Delete reading"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear Observation History?"
        description={`This will permanently delete all ${observations.length} saved observation(s) for ${experiment.title}.`}
        confirmLabel="Clear Observations"
        onConfirm={() => {
          setConfirmClearOpen(false);
          setSelectedIds([]);
          onClearAll();
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </section>
  );
};
