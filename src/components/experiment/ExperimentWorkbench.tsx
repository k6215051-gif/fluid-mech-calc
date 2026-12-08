import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileDown,
  Info,
  Plus,
  Printer,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import {
  CalculationHistoryEntry,
  CalculationResult,
  ExperimentDefinition,
  ObservationRecord,
} from '../../types/experiment';
import {
  appendCalculationHistory,
  clearExperimentObservations,
  loadCalculationHistory,
  loadExperimentObservations,
  loadLabSettings,
  recordRecentExperiment,
  saveExperimentObservations,
} from '../../storage/labStorage';
import { exportObservationsToCsv } from '../../utils/csvExport';
import { generateExperimentPdfReport } from '../../utils/pdfReport';
import { FormulaAccordion } from './FormulaAccordion';
import { ObservationTable } from './ObservationTable';
import { CompareReadingsModal } from './CompareReadingsModal';
import { ExperimentCharts } from './ExperimentCharts';

interface ExperimentWorkbenchProps {
  experiment: ExperimentDefinition;
}

export const ExperimentWorkbench: React.FC<ExperimentWorkbenchProps> = ({
  experiment,
}) => {
  const [inputs, setInputs] = useState<Record<string, number | string>>(() => ({
    ...experiment.defaultValues,
  }));
  const [isPlaceholder, setIsPlaceholder] = useState(true);
  const [showConstants, setShowConstants] = useState(false);
  const [observations, setObservations] = useState<ObservationRecord[]>(() =>
    loadExperimentObservations(experiment.id)
  );
  const [history, setHistory] = useState<CalculationHistoryEntry[]>(() =>
    loadCalculationHistory().filter((h) => h.experimentId === experiment.id)
  );
  const [result, setResult] = useState<CalculationResult>(() =>
    experiment.calculate(experiment.defaultValues)
  );
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareItems, setCompareItems] = useState<ObservationRecord[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const chartContainerRef = useRef<HTMLDivElement | null>(null);

  const settings = useMemo(() => loadLabSettings(), []);

  // Re-initialize when switching between experiment pages
  useEffect(() => {
    const defaults = { ...experiment.defaultValues };
    setInputs(defaults);
    setIsPlaceholder(true);
    setShowConstants(false);
    setObservations(loadExperimentObservations(experiment.id));
    setHistory(loadCalculationHistory().filter((h) => h.experimentId === experiment.id));
    setResult(experiment.calculate(defaults));
    recordRecentExperiment(experiment.id);
  }, [experiment]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const primaryFields = experiment.fields.filter((f) => !f.isConstant);
  const constantFields = experiment.fields.filter((f) => f.isConstant);

  const handleFieldChange = (key: string, value: number | string) => {
    setIsPlaceholder(false);
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const handleCalculate = () => {
    const computed = experiment.calculate(inputs);
    setResult(computed);
    const entry: CalculationHistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      experimentId: experiment.id,
      experimentTitle: experiment.title,
      category: experiment.category,
      timestamp: new Date().toISOString(),
      inputs: { ...inputs },
      summaryLabel: computed.summaryLabel,
      summaryValue: computed.summaryValue,
      hasWarnings: computed.issues.some((i) => i.severity === 'warning'),
      hasErrors: computed.issues.some((i) => i.severity === 'error'),
      issueMessages: computed.issues.map((i) => i.message),
    };
    const allUpdated = appendCalculationHistory(entry);
    setHistory(allUpdated.filter((h) => h.experimentId === experiment.id));
  };

  const handleAddObservation = () => {
    const computed = experiment.calculate(inputs);
    setResult(computed);
    if (!computed.valid) {
      showToast('Resolve input validation errors before adding an observation.');
      return;
    }

    const nextIndex = observations.length + 1;
    const record: ObservationRecord = {
      id: `obs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      experimentId: experiment.id,
      experimentTitle: experiment.title,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      label: `Run ${nextIndex}`,
      isPlaceholderDerived: isPlaceholder,
      inputs: { ...inputs },
      outputs: { ...computed.outputs },
      metrics: computed.metrics,
      issues: computed.issues,
    };

    const updated = [...observations, record];
    setObservations(updated);
    saveExperimentObservations(experiment.id, updated);
    showToast(`Saved ${record.label} to observation history.`);
  };

  const handleUpdateObservation = (
    id: string,
    updatedInputs: Record<string, number | string>,
    label: string
  ) => {
    const recomputed = experiment.calculate(updatedInputs);
    const updated = observations.map((obs) => {
      if (obs.id !== id) return obs;
      return {
        ...obs,
        label,
        isPlaceholderDerived: false,
        updatedAt: new Date().toISOString(),
        inputs: { ...updatedInputs },
        outputs: { ...recomputed.outputs },
        metrics: recomputed.metrics,
        issues: recomputed.issues,
      };
    });
    setObservations(updated);
    saveExperimentObservations(experiment.id, updated);
    showToast(`Updated ${label} and recalculated outputs.`);
  };

  const handleDeleteObservation = (id: string) => {
    const updated = observations.filter((o) => o.id !== id);
    setObservations(updated);
    saveExperimentObservations(experiment.id, updated);
  };

  const handleClearObservations = () => {
    setObservations([]);
    clearExperimentObservations(experiment.id);
    showToast('Cleared observations for this experiment.');
  };

  const handleReset = () => {
    const defaults = { ...experiment.defaultValues };
    setInputs(defaults);
    setIsPlaceholder(true);
    setResult(experiment.calculate(defaults));
    showToast('Reset inputs and constants to illustrative placeholders.');
  };

  const handleDownloadPdf = async () => {
    await generateExperimentPdfReport({
      experiment,
      inputs,
      result,
      observations,
      settings,
      chartContainer: chartContainerRef.current,
    });
  };

  const primaryMetrics = result.metrics.filter((m) => m.isPrimary);
  const secondaryMetrics = result.metrics.filter((m) => !m.isPrimary);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E9E3D7] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#F4E8C8] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#8F6A26]">
              {experiment.numberLabel}
            </span>
            <span className="text-xs font-medium uppercase tracking-wider text-[#718096]">
              {experiment.category}
            </span>
            {isPlaceholder && settings.showIllustrativeBadges && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#D49A35]/40 bg-[#F4E8C8]/60 px-2.5 py-0.5 text-[11px] font-medium text-[#8F6A26]">
                <Info className="h-3 w-3 text-[#B58A3A]" />
                Illustrative Placeholder Readings Loaded
              </span>
            )}
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#263238]">
            {experiment.title}
          </h2>
          <p className="mt-1 max-w-3xl text-sm text-[#718096]">
            {experiment.objective}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9E3D7] bg-white px-3.5 py-2 text-xs font-semibold text-[#263238] shadow-card transition hover:bg-[#FAF9F6]"
          >
            <FileDown className="h-4 w-4 text-[#B58A3A]" />
            Download PDF Report
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9E3D7] bg-white px-3.5 py-2 text-xs font-semibold text-[#263238] shadow-card transition hover:bg-[#FAF9F6]"
          >
            <Printer className="h-4 w-4 text-[#718096]" />
            Print
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="no-print rounded-lg border border-[#B58A3A]/35 bg-[#F4E8C8]/75 px-4 py-2.5 text-xs font-medium text-[#263238]">
          {toastMessage}
        </div>
      )}

      {/* Two-column Workbench */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Inputs, Constants, Actions */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-[#263238]">
                Laboratory Readings & Apparatus Inputs
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#718096]">
                {experiment.description}
              </p>
            </div>

            {isPlaceholder && (
              <div className="mb-4 rounded-lg border border-[#E9E3D7] bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#718096]">
                <span className="font-semibold text-[#263238]">Placeholder Notice:</span>{' '}
                Default values below are illustrative sample readings for verification. Replace with your observed lab data.
              </div>
            )}

            {/* Primary Observed Inputs */}
            <div className="space-y-3.5">
              {primaryFields.map((field) => (
                <div key={field.key}>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label
                      htmlFor={`input-${field.key}`}
                      className="text-xs font-semibold text-[#263238]"
                    >
                      {field.label}{' '}
                      <span className="font-mono text-[#B58A3A]">({field.symbol})</span>
                    </label>
                    <span className="rounded bg-[#FAF9F6] px-1.5 py-0.5 font-mono text-[11px] text-[#718096] border border-[#E9E3D7]">
                      {field.unit}
                    </span>
                  </div>

                  {field.presets && (
                    <div className="mb-1.5 flex flex-wrap gap-1.5">
                      {field.presets.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleFieldChange(field.key, preset.value)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                            Number(inputs[field.key]) === preset.value
                              ? 'bg-[#F4E8C8] text-[#263238] ring-1 ring-[#B58A3A]'
                              : 'border border-[#E9E3D7] bg-[#FAF9F6] text-[#718096] hover:text-[#263238]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {field.type === 'select' && field.options ? (
                    <select
                      id={`input-${field.key}`}
                      value={String(inputs[field.key] ?? '')}
                      onChange={(e) => {
                        const firstVal = field.options?.[0]?.value;
                        const nextVal =
                          typeof firstVal === 'number'
                            ? Number(e.target.value)
                            : e.target.value;
                        handleFieldChange(field.key, nextVal);
                      }}
                      className="w-full rounded-lg border border-[#E9E3D7] bg-white px-3 py-2 text-sm text-[#263238] transition focus:border-[#B58A3A] focus:outline-none focus:ring-2 focus:ring-[#F4E8C8]"
                    >
                      {field.options.map((opt) => (
                        <option key={String(opt.value)} value={String(opt.value)}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`input-${field.key}`}
                      type="number"
                      step={field.step ?? 'any'}
                      value={inputs[field.key] ?? ''}
                      onChange={(e) =>
                        handleFieldChange(
                          field.key,
                          e.target.value === '' ? '' : Number(e.target.value)
                        )
                      }
                      className="w-full rounded-lg border border-[#E9E3D7] bg-white px-3 py-2 font-mono text-sm text-[#263238] tabular-nums transition focus:border-[#B58A3A] focus:outline-none focus:ring-2 focus:ring-[#F4E8C8]"
                    />
                  )}
                  {field.helperText && (
                    <p className="mt-1 text-[11px] text-[#718096]">{field.helperText}</p>
                  )}
                </div>
              ))}
            </div>

            {/* Editable Constants Accordion */}
            {constantFields.length > 0 && (
              <div className="mt-5 rounded-lg border border-[#E9E3D7] bg-[#FAF9F6]/60">
                <button
                  type="button"
                  onClick={() => setShowConstants((s) => !s)}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-[#263238]"
                >
                  <span className="flex items-center gap-2">
                    <Sliders className="h-3.5 w-3.5 text-[#B58A3A]" />
                    Editable Apparatus & Fluid Constants ({constantFields.length})
                  </span>
                  {showConstants ? (
                    <ChevronDown className="h-4 w-4 text-[#718096]" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-[#718096]" />
                  )}
                </button>

                {showConstants && (
                  <div className="grid gap-3 border-t border-[#E9E3D7] p-3.5 sm:grid-cols-2">
                    {constantFields.map((c) => (
                      <div key={c.key}>
                        <div className="mb-1 flex items-center justify-between gap-1">
                          <label
                            htmlFor={`const-${c.key}`}
                            className="truncate text-[11px] font-medium text-[#263238]"
                            title={c.label}
                          >
                            {c.label} ({c.symbol})
                          </label>
                          <span className="shrink-0 font-mono text-[10px] text-[#718096]">
                            {c.unit}
                          </span>
                        </div>
                        <input
                          id={`const-${c.key}`}
                          type="number"
                          step="any"
                          value={inputs[c.key] ?? ''}
                          onChange={(e) =>
                            handleFieldChange(
                              c.key,
                              e.target.value === '' ? '' : Number(e.target.value)
                            )
                          }
                          className="w-full rounded-md border border-[#E9E3D7] bg-white px-2.5 py-1.5 font-mono text-xs text-[#263238] tabular-nums focus:border-[#B58A3A] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="no-print mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleCalculate}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#263238] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1a2327]"
              >
                <Calculator className="h-4 w-4 text-[#F4E8C8]" />
                Calculate
              </button>
              <button
                type="button"
                onClick={handleAddObservation}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#B58A3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8F6A26]"
              >
                <Plus className="h-4 w-4" />
                Add Observation
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E9E3D7] bg-white px-3.5 py-2.5 text-sm font-medium text-[#718096] transition hover:bg-[#FAF9F6] hover:text-[#263238]"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Results, Outputs, Validation Warnings */}
        <div className="space-y-5 lg:col-span-7">
          {/* Validation Warnings / Errors */}
          {result.issues.length > 0 && (
            <div className="space-y-2">
              {result.issues.map((issue) => {
                const isErr = issue.severity === 'error';
                const isWarn = issue.severity === 'warning';
                return (
                  <div
                    key={issue.id}
                    className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-xs ${
                      isErr
                        ? 'border-[#B83B3B]/35 bg-[#B83B3B]/8 text-[#7A1F1F]'
                        : isWarn
                        ? 'border-[#D49A35]/45 bg-[#F4E8C8]/55 text-[#7A5618]'
                        : 'border-[#E9E3D7] bg-white text-[#263238]'
                    }`}
                  >
                    {isErr ? (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B83B3B]" />
                    ) : isWarn ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D49A35]" />
                    ) : (
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B58A3A]" />
                    )}
                    <p className="leading-relaxed">{issue.message}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Main Result Cards */}
          <div className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-[#263238]">
                  Calculated Results
                </h3>
                <p className="text-xs text-[#718096]">
                  All numeric outputs displayed to 4 significant figures
                </p>
              </div>
              {result.valid && result.issues.every((i) => i.severity !== 'warning') && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#36856B]/12 px-2.5 py-1 text-xs font-medium text-[#36856B]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Valid Physics Check
                </span>
              )}
            </div>

            {primaryMetrics.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#E9E3D7] bg-[#FAF9F6] p-6 text-center text-xs text-[#718096]">
                Fix input validation errors on the left panel and click Calculate to view results.
              </div>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  {primaryMetrics.map((m) => (
                    <div
                      key={m.key}
                      className="rounded-xl border border-[#E9E3D7] bg-[#FAF9F6]/70 p-4 transition hover:border-[#B58A3A]/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#718096]">
                          {m.label}
                        </span>
                        <span className="rounded bg-[#F4E8C8]/75 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#8F6A26]">
                          {m.symbol}
                        </span>
                      </div>
                      <div className="mt-2 flex items-baseline gap-1.5">
                        <span className="font-mono text-2xl font-bold tracking-tight text-[#263238] tabular-nums">
                          {m.formattedValue}
                        </span>
                        {m.unit !== '—' && (
                          <span className="text-xs font-medium text-[#718096]">
                            {m.unit}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Secondary Intermediate Outputs */}
                {secondaryMetrics.length > 0 && (
                  <div className="mt-5">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                      Intermediate & Reference Quantities
                    </p>
                    <div className="divide-y divide-[#E9E3D7] rounded-lg border border-[#E9E3D7] bg-white">
                      {secondaryMetrics.map((m) => (
                        <div
                          key={m.key}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-[#B58A3A]">
                              {m.symbol}
                            </span>
                            <span className="text-[#263238]">{m.label}</span>
                          </div>
                          <div className="font-mono font-semibold text-[#263238] tabular-nums">
                            {m.formattedValue}{' '}
                            {m.unit !== '—' && (
                              <span className="font-normal text-[#718096]">
                                {m.unit}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Quick Formula Explanations */}
          {result.formulas.length > 0 && (
            <div className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
              <h4 className="text-sm font-semibold text-[#263238]">
                Methodology Summary
              </h4>
              <ul className="mt-2.5 space-y-2 text-xs text-[#718096]">
                {result.formulas.map((f) => (
                  <li key={f.id} className="flex items-start justify-between gap-3 border-b border-[#E9E3D7]/60 pb-2 last:border-0 last:pb-0">
                    <span>{f.title}</span>
                    <span className="shrink-0 font-mono font-semibold text-[#263238] tabular-nums">
                      {f.finalValue} {f.unit !== 'dimensionless' ? f.unit : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* BELOW: Expandable Formula Accordions */}
      <FormulaAccordion formulas={result.formulas} />

      {/* BELOW: Observation Table */}
      <ObservationTable
        experiment={experiment}
        observations={observations}
        onAddCurrent={handleAddObservation}
        onUpdateObservation={handleUpdateObservation}
        onDeleteObservation={handleDeleteObservation}
        onClearAll={handleClearObservations}
        onExportCsv={() => exportObservationsToCsv(experiment, observations)}
        onCompare={(selected) => {
          setCompareItems(selected);
          setCompareOpen(true);
        }}
      />

      {/* BELOW: Interactive Graphs */}
      <ExperimentCharts
        ref={chartContainerRef}
        charts={experiment.charts}
        observations={observations}
      />

      {/* BELOW: Previous Calculation History for this experiment */}
      <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4E8C8]/70 text-[#B58A3A]">
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#263238]">
              Previous Calculation Runs ({history.length})
            </h3>
            <p className="text-xs text-[#718096]">
              Click any previous run to reload its input readings into the workbench
            </p>
          </div>
        </div>

        {history.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#E9E3D7] bg-[#FAF9F6] px-4 py-4 text-xs text-[#718096]">
            No logged calculations for this experiment yet. Click Calculate to record a calculation run.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {history.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setInputs({ ...item.inputs });
                  setIsPlaceholder(false);
                  setResult(experiment.calculate(item.inputs));
                }}
                className="rounded-lg border border-[#E9E3D7] bg-[#FAF9F6]/60 p-3 text-left transition hover:border-[#B58A3A] hover:bg-white"
              >
                <div className="flex items-center justify-between text-[11px] text-[#718096]">
                  <span>{new Date(item.timestamp).toLocaleString()}</span>
                  {(item.hasWarnings || item.hasErrors) && (
                    <span className="font-semibold text-[#D49A35]">Flagged</span>
                  )}
                </div>
                <p className="mt-1 font-mono text-sm font-semibold text-[#263238] tabular-nums">
                  {item.summaryLabel}: {item.summaryValue}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      <CompareReadingsModal
        open={compareOpen}
        experiment={experiment}
        observations={compareItems}
        onClose={() => setCompareOpen(false)}
      />
    </div>
  );
};
