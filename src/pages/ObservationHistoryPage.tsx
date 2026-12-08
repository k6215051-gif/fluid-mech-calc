import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Download, History, Trash2 } from 'lucide-react';
import { EXPERIMENT_REGISTRY, getExperimentById } from '../registry/experimentRegistry';
import {
  loadAllObservations,
  saveExperimentObservations,
} from '../storage/labStorage';
import { exportObservationsToCsv } from '../utils/csvExport';
import { EmptyState } from '../components/common/EmptyState';

export const ObservationHistoryPage: React.FC = () => {
  const [observationsMap, setObservationsMap] = useState(() => loadAllObservations());
  const [filterExpId, setFilterExpId] = useState<string>('all');
  const [onlyWarnings, setOnlyWarnings] = useState(false);

  const flatRows = useMemo(() => {
    const entries = Object.values(observationsMap).flat();
    return entries
      .filter((obs) => filterExpId === 'all' || obs.experimentId === filterExpId)
      .filter((obs) =>
        onlyWarnings
          ? obs.issues.some((i) => i.severity === 'warning' || i.severity === 'error')
          : true
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [observationsMap, filterExpId, onlyWarnings]);

  const handleDelete = (experimentId: string, obsId: string) => {
    const nextList = (observationsMap[experimentId] ?? []).filter((o) => o.id !== obsId);
    saveExperimentObservations(experimentId, nextList);
    setObservationsMap(loadAllObservations());
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E9E3D7] pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#B58A3A]">
          Data Persistence • LocalStorage
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#263238]">
          Observation History
        </h1>
        <p className="mt-1 text-sm text-[#718096]">
          Inspect, filter, and export saved laboratory readings across every experiment.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E9E3D7] bg-white p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={filterExpId}
            onChange={(e) => setFilterExpId(e.target.value)}
            className="rounded-lg border border-[#E9E3D7] bg-[#FAF9F6] px-3 py-2 text-sm text-[#263238] focus:border-[#B58A3A] focus:outline-none"
          >
            <option value="all">All Experiments</option>
            {EXPERIMENT_REGISTRY.filter((e) => !e.isDemonstration).map((exp) => (
              <option key={exp.id} value={exp.id}>
                {exp.numberLabel} — {exp.shortTitle}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#263238]">
            <input
              type="checkbox"
              checked={onlyWarnings}
              onChange={(e) => setOnlyWarnings(e.target.checked)}
              className="h-4 w-4 rounded border-[#E9E3D7] accent-[#B58A3A]"
            />
            Show only results requiring attention
          </label>
        </div>

        {filterExpId !== 'all' && (observationsMap[filterExpId]?.length ?? 0) > 0 && (
          <button
            type="button"
            onClick={() => {
              const exp = getExperimentById(filterExpId);
              if (exp) {
                exportObservationsToCsv(exp, observationsMap[filterExpId] ?? []);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B58A3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#8F6A26]"
          >
            <Download className="h-3.5 w-3.5" />
            Export Filtered CSV
          </button>
        )}
      </div>

      {flatRows.length === 0 ? (
        <EmptyState
          icon={History}
          title="No matching observations saved"
          description="Add observations inside any experiment page to build a persistent laboratory logbook."
          action={
            <Link
              to="/experiments/major-losses"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B58A3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8F6A26]"
            >
              Open Major Losses
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {flatRows.map((obs) => {
            const exp = getExperimentById(obs.experimentId);
            const hasAttention = obs.issues.some(
              (i) => i.severity === 'warning' || i.severity === 'error'
            );
            const primary = obs.metrics.filter((m) => m.isPrimary).slice(0, 4);

            return (
              <div
                key={obs.id}
                className="rounded-xl border border-[#E9E3D7] bg-white p-4 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#F4E8C8] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#8F6A26]">
                        {exp?.numberLabel ?? 'EXP'}
                      </span>
                      <span className="text-sm font-bold text-[#263238]">
                        {obs.experimentTitle}
                      </span>
                      <span className="rounded border border-[#E9E3D7] bg-[#FAF9F6] px-2 py-0.5 text-xs font-medium text-[#263238]">
                        {obs.label}
                      </span>
                      {obs.isPlaceholderDerived && (
                        <span className="rounded bg-[#F4E8C8]/65 px-2 py-0.5 text-[10px] font-medium text-[#8F6A26]">
                          Sample Placeholder
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#718096]">
                      Recorded {new Date(obs.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {hasAttention ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#D49A35]/15 px-2.5 py-1 text-[11px] font-semibold text-[#8F6A26]">
                        <AlertTriangle className="h-3.5 w-3.5 text-[#D49A35]" />
                        Attention
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#36856B]/12 px-2.5 py-1 text-[11px] font-semibold text-[#36856B]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Valid
                      </span>
                    )}

                    {exp && (
                      <Link
                        to={exp.route}
                        className="rounded-lg border border-[#E9E3D7] bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-[#263238] hover:border-[#B58A3A]"
                      >
                        Open
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(obs.experimentId, obs.id)}
                      className="rounded-lg border border-[#E9E3D7] p-1.5 text-[#718096] hover:text-[#B83B3B]"
                      title="Delete observation"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {primary.map((m) => (
                    <div
                      key={m.key}
                      className="rounded-lg border border-[#E9E3D7] bg-[#FAF9F6]/65 px-3 py-2 text-xs"
                    >
                      <span className="text-[#718096]">{m.label}: </span>
                      <span className="font-mono font-semibold text-[#263238] tabular-nums">
                        {m.formattedValue} {m.unit !== '—' ? m.unit : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
