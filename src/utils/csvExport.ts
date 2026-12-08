import { ExperimentDefinition, ObservationRecord } from '../types/experiment';

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportObservationsToCsv(
  experiment: ExperimentDefinition,
  observations: ObservationRecord[]
): void {
  if (observations.length === 0) return;

  const inputKeys = experiment.fields.map((f) => f.key);
  const outputKeys = Array.from(
    new Set(observations.flatMap((obs) => Object.keys(obs.outputs)))
  );

  const headers = [
    'Observation Label',
    'Timestamp',
    'Placeholder Flag',
    ...experiment.fields.map((f) => `${f.label} (${f.unit})`),
    ...outputKeys.map((k) => {
      const m = observations[0]?.metrics.find((item) => item.key === k);
      return m ? `${m.label} (${m.unit})` : k;
    }),
    'Warnings/Errors',
  ];

  const rows = observations.map((obs) => [
    obs.label,
    new Date(obs.createdAt).toLocaleString(),
    obs.isPlaceholderDerived ? 'Illustrative Default' : 'Lab Reading',
    ...inputKeys.map((k) => obs.inputs[k] ?? ''),
    ...outputKeys.map((k) => {
      const val = obs.outputs[k];
      return typeof val === 'number' ? Number(val.toPrecision(4)) : val ?? '';
    }),
    obs.issues.map((i) => `[${i.severity.toUpperCase()}] ${i.message}`).join(' | '),
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${experiment.slug}-observations-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
