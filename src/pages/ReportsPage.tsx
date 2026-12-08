import React, { useMemo, useRef, useState } from 'react';
import { Download, FileDown, FileText, Printer } from 'lucide-react';
import {
  CALCULABLE_EXPERIMENTS,
  getExperimentById,
} from '../registry/experimentRegistry';
import {
  loadExperimentObservations,
  loadLabSettings,
} from '../storage/labStorage';
import { exportObservationsToCsv } from '../utils/csvExport';
import { generateExperimentPdfReport } from '../utils/pdfReport';
import { MathFormula } from '../components/common/MathFormula';
import { ExperimentCharts } from '../components/experiment/ExperimentCharts';

export const ReportsPage: React.FC = () => {
  const [selectedExpId, setSelectedExpId] = useState(CALCULABLE_EXPERIMENTS[0].id);
  const [isGenerating, setIsGenerating] = useState(false);
  const chartRef = useRef<HTMLDivElement | null>(null);

  const experiment = useMemo(
    () => getExperimentById(selectedExpId) ?? CALCULABLE_EXPERIMENTS[0],
    [selectedExpId]
  );

  const observations = useMemo(
    () => loadExperimentObservations(experiment.id),
    [experiment.id]
  );
  const settings = useMemo(() => loadLabSettings(), []);

  const activeInputs = useMemo(() => {
    const latest = observations[observations.length - 1];
    return latest ? latest.inputs : experiment.defaultValues;
  }, [observations, experiment]);

  const activeResult = useMemo(
    () => experiment.calculate(activeInputs),
    [experiment, activeInputs]
  );

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    try {
      await generateExperimentPdfReport({
        experiment,
        inputs: activeInputs,
        result: activeResult,
        observations,
        settings,
        chartContainer: chartRef.current,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-start justify-between gap-4 border-b border-[#E9E3D7] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#B58A3A]">
            Documentation • PDF, CSV & Print
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#263238]">
            Laboratory Report Generator
          </h1>
          <p className="mt-1 text-sm text-[#718096]">
            Compile complete laboratory reports with objective, formulas, step-by-step calculations, observation tables, and graphs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 rounded-lg bg-[#B58A3A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#8F6A26] disabled:opacity-60"
          >
            <FileDown className="h-4 w-4" />
            {isGenerating ? 'Generating PDF...' : 'Download PDF Report'}
          </button>

          {observations.length > 0 && (
            <button
              type="button"
              onClick={() => exportObservationsToCsv(experiment, observations)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E9E3D7] bg-white px-3.5 py-2 text-xs font-semibold text-[#263238] hover:bg-[#FAF9F6]"
            >
              <Download className="h-4 w-4 text-[#B58A3A]" />
              Export CSV
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E9E3D7] bg-white px-3.5 py-2 text-xs font-semibold text-[#263238] hover:bg-[#FAF9F6]"
          >
            <Printer className="h-4 w-4 text-[#718096]" />
            Print Report
          </button>
        </div>
      </div>

      {/* Selector */}
      <div className="no-print rounded-xl border border-[#E9E3D7] bg-white p-4 shadow-card">
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#718096]">
          Select Experiment for Report Preview
        </label>
        <select
          value={selectedExpId}
          onChange={(e) => setSelectedExpId(e.target.value)}
          className="mt-2 w-full max-w-md rounded-lg border border-[#E9E3D7] bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#263238] focus:border-[#B58A3A] focus:outline-none"
        >
          {CALCULABLE_EXPERIMENTS.map((exp) => (
            <option key={exp.id} value={exp.id}>
              {exp.numberLabel} — {exp.title} ({loadExperimentObservations(exp.id).length} obs)
            </option>
          ))}
        </select>
      </div>

      {/* Printable Preview Sheet */}
      <article className="space-y-6 rounded-2xl border border-[#E9E3D7] bg-white p-6 shadow-card sm:p-8">
        <header className="border-b-2 border-[#B58A3A] pb-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#B58A3A]">
                {settings.departmentName} • {settings.labName}
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#263238]">
                {experiment.numberLabel}: {experiment.title}
              </h2>
            </div>
            <div className="text-right text-xs text-[#718096]">
              <p className="flex items-center justify-end gap-1 font-medium text-[#263238]">
                <FileText className="h-3.5 w-3.5 text-[#B58A3A]" />
                {new Date().toLocaleString()}
              </p>
              {settings.studentName && <p>Student: {settings.studentName}</p>}
              {settings.rollNumber && <p>Roll No: {settings.rollNumber}</p>}
            </div>
          </div>
        </header>

        <section>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#263238]">
            1. Objective
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#263238]">
            {experiment.objective}
          </p>
        </section>

        <section className="print-break-inside-avoid">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#263238]">
            2. Input Observations ({observations.length > 0 ? 'Latest Saved Reading' : 'Illustrative Defaults'})
          </h3>
          <div className="mt-2 overflow-x-auto rounded-lg border border-[#E9E3D7]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E9E3D7] bg-[#FAF9F6] text-[#718096]">
                  <th className="px-3 py-2">Parameter</th>
                  <th className="px-3 py-2">Symbol</th>
                  <th className="px-3 py-2">Value</th>
                  <th className="px-3 py-2">Unit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E3D7]">
                {experiment.fields.map((f) => (
                  <tr key={f.key}>
                    <td className="px-3 py-2 font-medium text-[#263238]">{f.label}</td>
                    <td className="px-3 py-2 font-mono text-[#B58A3A]">{f.symbol}</td>
                    <td className="px-3 py-2 font-mono font-semibold text-[#263238]">
                      {String(activeInputs[f.key] ?? '—')}
                    </td>
                    <td className="px-3 py-2 text-[#718096]">{f.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="print-break-inside-avoid">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#263238]">
            3. Formulas & Calculation Steps
          </h3>
          <div className="mt-2 space-y-3">
            {activeResult.formulas.map((f) => (
              <div
                key={f.id}
                className="rounded-lg border border-[#E9E3D7] bg-[#FAF9F6]/60 p-4"
              >
                <p className="text-xs font-bold text-[#263238]">{f.title}</p>
                <div className="my-2">
                  <MathFormula latex={f.equationLatex} displayMode />
                </div>
                <div className="my-2">
                  <MathFormula latex={f.substitutedLatex} displayMode />
                </div>
                <ul className="space-y-1 text-xs font-mono text-[#718096]">
                  {f.calculationSteps.map((s, idx) => (
                    <li key={idx}>• {s}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="print-break-inside-avoid">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#263238]">
            4. Results Summary
          </h3>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeResult.metrics.map((m) => (
              <div
                key={m.key}
                className="rounded-lg border border-[#E9E3D7] bg-[#FAF9F6]/70 px-3.5 py-2.5"
              >
                <p className="text-xs text-[#718096]">{m.label}</p>
                <p className="mt-1 font-mono text-base font-bold text-[#263238] tabular-nums">
                  {m.formattedValue}{' '}
                  {m.unit !== '—' && (
                    <span className="text-xs font-normal text-[#718096]">{m.unit}</span>
                  )}
                </p>
              </div>
            ))}
          </div>
        </section>

        {observations.length > 0 && (
          <section className="print-break-inside-avoid">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#263238]">
              5. Recorded Observation Table ({observations.length} Readings)
            </h3>
            <div className="mt-2 overflow-x-auto rounded-lg border border-[#E9E3D7]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E9E3D7] bg-[#F4E8C8]/45 text-[#263238]">
                    <th className="px-3 py-2">Run</th>
                    {experiment.fields
                      .filter((f) => !f.isConstant)
                      .map((f) => (
                        <th key={f.key} className="px-3 py-2">
                          {f.symbol} ({f.unit})
                        </th>
                      ))}
                    {activeResult.metrics
                      .filter((m) => m.isPrimary)
                      .map((m) => (
                        <th key={m.key} className="px-3 py-2">
                          {m.symbol}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9E3D7]">
                  {observations.map((obs) => (
                    <tr key={obs.id}>
                      <td className="px-3 py-2 font-semibold">{obs.label}</td>
                      {experiment.fields
                        .filter((f) => !f.isConstant)
                        .map((f) => (
                          <td key={f.key} className="px-3 py-2 font-mono">
                            {String(obs.inputs[f.key] ?? '—')}
                          </td>
                        ))}
                      {activeResult.metrics
                        .filter((m) => m.isPrimary)
                        .map((m) => {
                          const match = obs.metrics.find((item) => item.key === m.key);
                          return (
                            <td key={m.key} className="px-3 py-2 font-mono font-semibold">
                              {match ? match.formattedValue : '—'}
                            </td>
                          );
                        })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <ExperimentCharts
          ref={chartRef}
          charts={experiment.charts}
          observations={observations}
        />
      </article>
    </div>
  );
};
