import React, { forwardRef } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  ComposedChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LineChart as LineChartIcon } from 'lucide-react';
import { ExperimentChartSpec, ObservationRecord } from '../../types/experiment';
import { EmptyState } from '../common/EmptyState';
import { formatSigFigs } from '../../calculations/format';

interface ExperimentChartsProps {
  charts: ExperimentChartSpec[];
  observations: ObservationRecord[];
}

export const ExperimentCharts = forwardRef<HTMLDivElement, ExperimentChartsProps>(
  ({ charts, observations }, ref) => {
    if (charts.length === 0) return null;

    const validObservations = observations.filter(
      (obs) => Object.keys(obs.outputs).length > 0
    );

    return (
      <section ref={ref} className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4E8C8]/70 text-[#B58A3A]">
            <LineChartIcon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#263238]">
              Interactive Performance & Calibration Graphs
            </h3>
            <p className="text-xs text-[#718096]">
              Generated strictly from saved laboratory observations ({validObservations.length} plotted points)
            </p>
          </div>
        </div>

        {validObservations.length === 0 ? (
          <EmptyState
            icon={LineChartIcon}
            title="No observation points to plot"
            description="Charts display actual saved readings only. Add at least one observation (two or more recommended for curves) to render interactive plots."
            compact
          />
        ) : (
          <div className={`grid gap-6 ${charts.length > 1 ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
            {charts.map((chart) => {
              const rows = validObservations
                .map((obs) => {
                  const rawX = obs.outputs[chart.xKey] ?? obs.inputs[chart.xKey];
                  const xVal = typeof rawX === 'number' ? rawX : Number(rawX);
                  const row: Record<string, number | string> = {
                    runLabel: obs.label,
                    [chart.xKey]: xVal,
                  };
                  chart.series.forEach((s) => {
                    const rawY = obs.outputs[s.dataKey];
                    if (typeof rawY === 'number' && Number.isFinite(rawY)) {
                      row[s.dataKey] = rawY;
                    }
                  });
                  if (chart.idealDiagonal && Number.isFinite(xVal)) {
                    row.__ideal = xVal;
                  }
                  return row;
                })
                .filter((row) => Number.isFinite(Number(row[chart.xKey])))
                .sort((a, b) => Number(a[chart.xKey]) - Number(b[chart.xKey]));

              return (
                <div
                  key={chart.id}
                  className="rounded-xl border border-[#E9E3D7] bg-[#FAF9F6]/45 p-4"
                >
                  <div className="mb-3">
                    <h4 className="text-sm font-semibold text-[#263238]">{chart.title}</h4>
                    {chart.subtitle && (
                      <p className="text-xs text-[#718096]">{chart.subtitle}</p>
                    )}
                  </div>

                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={rows}
                        margin={{ top: 12, right: 20, bottom: 26, left: 14 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E9E3D7" />
                        <XAxis
                          dataKey={chart.xKey}
                          type="number"
                          domain={['auto', 'auto']}
                          tickFormatter={(v) => formatSigFigs(Number(v), 3)}
                          tick={{ fill: '#718096', fontSize: 11 }}
                          stroke="#E9E3D7"
                          label={{
                            value: `${chart.xLabel}${chart.xUnit !== '—' ? ` (${chart.xUnit})` : ''}`,
                            position: 'insideBottom',
                            offset: -14,
                            fill: '#263238',
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        />
                        <YAxis
                          type="number"
                          domain={['auto', 'auto']}
                          tickFormatter={(v) => formatSigFigs(Number(v), 3)}
                          tick={{ fill: '#718096', fontSize: 11 }}
                          stroke="#E9E3D7"
                          label={{
                            value: `${chart.yLabel}${chart.yUnit !== '—' ? ` (${chart.yUnit})` : ''}`,
                            angle: -90,
                            position: 'insideLeft',
                            offset: 2,
                            fill: '#263238',
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderColor: '#E9E3D7',
                            borderRadius: '0.5rem',
                            fontSize: '12px',
                            color: '#263238',
                          }}
                          formatter={(value: number | string, name: string) => [
                            typeof value === 'number' ? formatSigFigs(value, 4) : value,
                            name,
                          ]}
                          labelFormatter={(label) =>
                            `${chart.xLabel}: ${formatSigFigs(Number(label), 4)} ${
                              chart.xUnit !== '—' ? chart.xUnit : ''
                            }`
                          }
                        />
                        <Legend
                          verticalAlign="top"
                          height={28}
                          wrapperStyle={{ fontSize: '11px' }}
                        />

                        {chart.referenceLines?.map((refLine) => (
                          <ReferenceLine
                            key={refLine.label}
                            y={refLine.y}
                            x={refLine.x}
                            stroke={refLine.color}
                            strokeDasharray="5 4"
                            label={{
                              value: refLine.label,
                              fill: refLine.color,
                              fontSize: 10,
                              position: 'insideTopRight',
                            }}
                          />
                        ))}

                        {chart.idealDiagonal && (
                          <Line
                            type="linear"
                            dataKey="__ideal"
                            name="Ideal Reference (1:1)"
                            stroke="#718096"
                            strokeDasharray="4 4"
                            dot={false}
                            strokeWidth={1.5}
                          />
                        )}

                        {chart.series.map((s) => (
                          <React.Fragment key={s.dataKey}>
                            <Line
                              type="monotone"
                              dataKey={s.dataKey}
                              name={s.name}
                              stroke={s.color}
                              strokeWidth={2.2}
                              dot={{ r: 4, fill: s.color, stroke: '#FFFFFF', strokeWidth: 1.5 }}
                              activeDot={{ r: 6 }}
                            />
                            <Scatter
                              dataKey={s.dataKey}
                              fill={s.color}
                              legendType="none"
                            />
                          </React.Fragment>
                        ))}
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  }
);

ExperimentCharts.displayName = 'ExperimentCharts';
