import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calculator,
  Clock,
  FlaskConical,
  History,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CORE_LAB_EXPERIMENTS,
  EXPERIMENT_REGISTRY,
  getExperimentById,
} from '../registry/experimentRegistry';
import {
  loadAllObservations,
  loadCalculationHistory,
  loadRecentExperiments,
} from '../storage/labStorage';
import { formatSigFigs } from '../calculations/format';
import { StatCard } from '../components/common/StatCard';
import { EmptyState } from '../components/common/EmptyState';

export const DashboardPage: React.FC = () => {
  const allObservations = useMemo(() => loadAllObservations(), []);
  const history = useMemo(() => loadCalculationHistory(), []);
  const recentIds = useMemo(() => loadRecentExperiments(), []);

  const flatObservations = useMemo(
    () => Object.values(allObservations).flat(),
    [allObservations]
  );

  const attentionItems = useMemo(
    () =>
      flatObservations.filter((obs) =>
        obs.issues.some((i) => i.severity === 'warning' || i.severity === 'error')
      ),
    [flatObservations]
  );

  const recentExperiments = useMemo(
    () =>
      recentIds
        .map((id) => getExperimentById(id))
        .filter((e): e is NonNullable<typeof e> => Boolean(e)),
    [recentIds]
  );

  // Coefficient of Discharge comparison (saved observations only)
  const cdComparisonData = useMemo(() => {
    const ids = [
      'venturimeter',
      'orifice-meter',
      'flow-nozzle',
      'v-notch',
      'rectangular-notch',
    ];
    return ids
      .map((id) => {
        const exp = getExperimentById(id);
        const obsList = (allObservations[id] ?? []).filter(
          (o) => typeof o.outputs.Cd === 'number' && Number.isFinite(o.outputs.Cd)
        );
        if (!exp || obsList.length === 0) return null;
        const avgCd =
          obsList.reduce((acc, o) => acc + Number(o.outputs.Cd), 0) / obsList.length;
        return {
          name: exp.shortTitle,
          avgCd: Number(avgCd.toPrecision(4)),
          readings: obsList.length,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [allObservations]);

  // Coefficient of Impact comparison (saved observations only)
  const ciComparisonData = useMemo(() => {
    const ids = [
      'impact-flat-vane',
      'impact-inclined-vane',
      'impact-hemispherical-vane',
    ];
    return ids
      .map((id) => {
        const exp = getExperimentById(id);
        const obsList = (allObservations[id] ?? []).filter(
          (o) => typeof o.outputs.Ci === 'number' && Number.isFinite(o.outputs.Ci)
        );
        if (!exp || obsList.length === 0) return null;
        const avgCi =
          obsList.reduce((acc, o) => acc + Number(o.outputs.Ci), 0) / obsList.length;
        return {
          name: exp.shortTitle,
          avgCi: Number(avgCi.toPrecision(4)),
          readings: obsList.length,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [allObservations]);

  // Pump Efficiency comparison (saved observations only)
  const pumpEfficiencyData = useMemo(() => {
    const ids = ['single-stage-pump', 'multi-stage-pump', 'reciprocating-pump'];
    return ids
      .map((id) => {
        const exp = getExperimentById(id);
        const obsList = (allObservations[id] ?? []).filter(
          (o) => typeof o.outputs.eta === 'number' && Number.isFinite(o.outputs.eta)
        );
        if (!exp || obsList.length === 0) return null;
        const avgEta =
          obsList.reduce((acc, o) => acc + Number(o.outputs.eta), 0) / obsList.length;
        const peakEta = Math.max(...obsList.map((o) => Number(o.outputs.eta)));
        return {
          name: exp.shortTitle,
          avgEta: Number(avgEta.toPrecision(4)),
          peakEta: Number(peakEta.toPrecision(4)),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [allObservations]);

  // Compressor Efficiency series (saved observations only)
  const compressorData = useMemo(() => {
    const obsList = allObservations['two-stage-compressor'] ?? [];
    return obsList
      .filter(
        (o) =>
          typeof o.outputs.etaO === 'number' && typeof o.outputs.etaVol === 'number'
      )
      .map((o) => ({
        run: o.label,
        Qa: Number(o.outputs.Qa),
        etaO: Number(Number(o.outputs.etaO).toPrecision(4)),
        etaVol: Number(Number(o.outputs.etaVol).toPrecision(4)),
      }));
  }, [allObservations]);

  // Blower Efficiency series (saved observations only)
  const blowerData = useMemo(() => {
    const obsList = allObservations['centrifugal-blower'] ?? [];
    return obsList
      .filter((o) => typeof o.outputs.eta === 'number')
      .map((o) => ({
        run: o.label,
        gate: `${o.inputs.gateOpening ?? ''}%`,
        eta: Number(Number(o.outputs.eta).toPrecision(4)),
      }));
  }, [allObservations]);

  return (
    <div className="space-y-7">
      {/* Hero Banner */}
      <div className="rounded-2xl border border-[#E9E3D7] bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#B58A3A]">
              B.Tech Aerospace Engineering • Laboratory Workbench
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#263238] sm:text-3xl">
              Fluid Mechanics Lab Calculator
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#718096]">
              Precision laboratory computation, multi-observation analysis, KaTeX step-by-step derivations, and printable PDF reports across all fluid mechanics and turbomachinery apparatus.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/experiments/major-losses"
              className="inline-flex items-center gap-2 rounded-lg bg-[#B58A3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8F6A26]"
            >
              Start Experiment
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/reference/formula-library"
              className="inline-flex items-center gap-2 rounded-lg border border-[#E9E3D7] bg-[#FAF9F6] px-4 py-2.5 text-sm font-semibold text-[#263238] transition hover:bg-[#F4E8C8]/60"
            >
              Formula Library
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Experiments"
          value={CORE_LAB_EXPERIMENTS.length}
          subtitle={`${EXPERIMENT_REGISTRY.length} modules incl. Reynolds Ref`}
          icon={FlaskConical}
          tone="gold"
        />
        <StatCard
          label="Total Observations"
          value={flatObservations.length}
          subtitle="Saved readings in LocalStorage"
          icon={Activity}
          tone="success"
        />
        <StatCard
          label="Total Calculations"
          value={history.length}
          subtitle="Logged evaluation runs"
          icon={Calculator}
          tone="default"
        />
        <StatCard
          label="Results Requiring Attention"
          value={attentionItems.length}
          subtitle="Readings with validation warnings"
          icon={AlertTriangle}
          tone={attentionItems.length > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Recently Accessed & Recent Calculation History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#B58A3A]" />
              <h2 className="text-base font-semibold text-[#263238]">
                Recently Accessed Experiments
              </h2>
            </div>
          </div>

          {recentExperiments.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No experiments opened yet"
              description="Open any experiment from the sidebar or quick-access grid below to track your recent lab sessions."
              compact
            />
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {recentExperiments.map((exp) => (
                <Link
                  key={exp.id}
                  to={exp.route}
                  className="group rounded-lg border border-[#E9E3D7] bg-[#FAF9F6]/60 p-3.5 transition hover:border-[#B58A3A] hover:bg-white"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-[#F4E8C8] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#8F6A26]">
                      {exp.numberLabel}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#718096] transition group-hover:translate-x-0.5 group-hover:text-[#B58A3A]" />
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#263238]">
                    {exp.shortTitle}
                  </p>
                  <p className="text-xs text-[#718096]">{exp.category}</p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#B58A3A]" />
              <h2 className="text-base font-semibold text-[#263238]">
                Recent Calculation History
              </h2>
            </div>
            {history.length > 0 && (
              <Link
                to="/observations"
                className="text-xs font-semibold text-[#B58A3A] hover:underline"
              >
                View all
              </Link>
            )}
          </div>

          {history.length === 0 ? (
            <EmptyState
              icon={History}
              title="No calculation history recorded"
              description="Click 'Calculate' inside any experiment workbench to log calculation runs here."
              compact
            />
          ) : (
            <div className="divide-y divide-[#E9E3D7] rounded-lg border border-[#E9E3D7]">
              {history.slice(0, 5).map((item) => {
                const exp = getExperimentById(item.experimentId);
                return (
                  <Link
                    key={item.id}
                    to={exp?.route ?? '/'}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition hover:bg-[#FAF9F6]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#263238]">
                        {item.experimentTitle}
                      </p>
                      <p className="text-[11px] text-[#718096]">
                        {new Date(item.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono font-semibold text-[#263238] tabular-nums">
                        {item.summaryValue}
                      </p>
                      {(item.hasWarnings || item.hasErrors) && (
                        <span className="text-[10px] font-semibold text-[#D49A35]">
                          Attention
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Dashboard Comparison Charts (Actual Saved Readings Only) */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Coefficient of Discharge Comparison */}
        <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#263238]">
                Coefficient of Discharge (Cd) Comparison
              </h3>
              <p className="text-xs text-[#718096]">
                Mean Cd from saved Flow Measurement observations
              </p>
            </div>
            <BarChart3 className="h-4 w-4 text-[#B58A3A]" />
          </div>

          {cdComparisonData.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No Flow Measurement observations saved"
              description="Save observations in Venturimeter, Orifice Meter, Flow Nozzle, V-Notch, or Rectangular Notch to compare Cd."
              compact
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cdComparisonData} margin={{ top: 10, right: 16, bottom: 16, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E3D7" />
                  <XAxis dataKey="name" tick={{ fill: '#718096', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#718096', fontSize: 11 }} domain={[0, 'auto']} />
                  <Tooltip
                    formatter={(v: number) => [formatSigFigs(v, 4), 'Mean Cd']}
                    contentStyle={{ borderColor: '#E9E3D7', borderRadius: '0.5rem', fontSize: '12px' }}
                  />
                  <Bar dataKey="avgCd" name="Mean Cd" fill="#B58A3A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Coefficient of Impact Comparison */}
        <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#263238]">
                Coefficient of Impact (Ci) Comparison
              </h3>
              <p className="text-xs text-[#718096]">
                Mean Ci across Flat, Inclined, and Hemispherical vanes
              </p>
            </div>
            <BarChart3 className="h-4 w-4 text-[#36856B]" />
          </div>

          {ciComparisonData.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No Impact of Jet observations saved"
              description="Add readings in Flat Vane, Inclined Vane, or Hemispherical Vane to compare Ci."
              compact
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ciComparisonData} margin={{ top: 10, right: 16, bottom: 16, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E3D7" />
                  <XAxis dataKey="name" tick={{ fill: '#718096', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#718096', fontSize: 11 }} domain={[0, 'auto']} />
                  <Tooltip
                    formatter={(v: number) => [formatSigFigs(v, 4), 'Mean Ci']}
                    contentStyle={{ borderColor: '#E9E3D7', borderRadius: '0.5rem', fontSize: '12px' }}
                  />
                  <Bar dataKey="avgCi" name="Mean Ci" fill="#36856B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Pump Efficiency Chart */}
        <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[#263238]">
              Pump Efficiency Comparison (%)
            </h3>
            <p className="text-xs text-[#718096]">
              Mean & peak overall efficiency across saved pump runs
            </p>
          </div>

          {pumpEfficiencyData.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No Pump observations saved"
              description="Save observations in Single-Stage, Multi-Stage, or Reciprocating Pump to display efficiency comparisons."
              compact
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pumpEfficiencyData} margin={{ top: 10, right: 16, bottom: 16, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E3D7" />
                  <XAxis dataKey="name" tick={{ fill: '#718096', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#718096', fontSize: 11 }} unit="%" />
                  <Tooltip contentStyle={{ borderColor: '#E9E3D7', borderRadius: '0.5rem', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="avgEta" name="Mean η (%)" fill="#B58A3A" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="peakEta" name="Peak η (%)" fill="#36856B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Compressor & Blower Efficiency Charts */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-[#263238]">
                Compressor Efficiency (%)
              </h3>
              <p className="text-xs text-[#718096]">ηo & ηvol by saved run</p>
            </div>
            {compressorData.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No compressor data"
                description="Save readings in Two-Stage Air Compressor."
                compact
              />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={compressorData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9E3D7" />
                    <XAxis dataKey="run" tick={{ fill: '#718096', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#718096', fontSize: 10 }} unit="%" />
                    <Tooltip contentStyle={{ borderColor: '#E9E3D7', fontSize: '11px' }} />
                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                    <Line type="monotone" dataKey="etaO" name="ηo (%)" stroke="#B58A3A" strokeWidth={2} />
                    <Line type="monotone" dataKey="etaVol" name="ηvol (%)" stroke="#36856B" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-[#263238]">
                Blower Efficiency (%)
              </h3>
              <p className="text-xs text-[#718096]">η across gate openings</p>
            </div>
            {blowerData.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No blower data"
                description="Save readings in Centrifugal Air Blower."
                compact
              />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={blowerData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9E3D7" />
                    <XAxis dataKey="gate" tick={{ fill: '#718096', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#718096', fontSize: 10 }} unit="%" />
                    <Tooltip contentStyle={{ borderColor: '#E9E3D7', fontSize: '11px' }} />
                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                    <Line type="monotone" dataKey="eta" name="η (%)" stroke="#263238" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Quick-Access Experiment Cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#263238]">
              Quick-Access Laboratory Modules
            </h2>
            <p className="text-xs text-[#718096]">
              All {EXPERIMENT_REGISTRY.length} laboratory experiments, demonstrations, and aerospace reference tools
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {EXPERIMENT_REGISTRY.map((exp) => {
            const count = (allObservations[exp.id] ?? []).length;
            return (
              <Link
                key={exp.id}
                to={exp.route}
                className="group flex flex-col justify-between rounded-xl border border-[#E9E3D7] bg-white p-4 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-[#B58A3A] hover:shadow-elevated"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#F4E8C8] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#8F6A26]">
                      {exp.numberLabel}
                    </span>
                    <span className="text-[11px] font-medium text-[#718096]">
                      {exp.category}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-[#263238] group-hover:text-[#B58A3A]">
                    {exp.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#718096]">
                    {exp.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E9E3D7]/70 pt-3 text-xs">
                  <span className="font-mono text-[#718096]">
                    {exp.isDemonstration
                      ? 'Visual Demo'
                      : `${count} obs saved`}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#B58A3A]">
                    Open
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
