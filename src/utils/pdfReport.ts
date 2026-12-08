import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  CalculationResult,
  ExperimentDefinition,
  LabSettings,
  ObservationRecord,
} from '../types/experiment';

async function svgElementToPngDataUrl(svgEl: SVGElement): Promise<string | null> {
  try {
    const cloned = svgEl.cloneNode(true) as SVGElement;
    const rect = svgEl.getBoundingClientRect();
    const width = Math.max(rect.width || 600, 400);
    const height = Math.max(rect.height || 260, 200);
    cloned.setAttribute('width', String(width));
    cloned.setAttribute('height', String(height));
    cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(cloned);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    return await new Promise<string | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width * 2;
        canvas.height = height * 2;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(2, 2);
        ctx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    });
  } catch {
    return null;
  }
}

export async function generateExperimentPdfReport(params: {
  experiment: ExperimentDefinition;
  inputs: Record<string, number | string>;
  result: CalculationResult;
  observations: ObservationRecord[];
  settings: LabSettings;
  chartContainer?: HTMLElement | null;
}): Promise<void> {
  const { experiment, inputs, result, observations, settings, chartContainer } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 16;

  // Header band
  doc.setFillColor(250, 249, 246);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setDrawColor(181, 138, 58);
  doc.setLineWidth(0.6);
  doc.line(14, 34, pageWidth - 14, 34);

  doc.setTextColor(181, 138, 58);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`${experiment.numberLabel}  •  ${experiment.category.toUpperCase()}  •  ${settings.labName.toUpperCase()}`, 14, 12);

  doc.setTextColor(38, 50, 56);
  doc.setFontSize(16);
  doc.text(experiment.title, 14, 20);

  doc.setTextColor(113, 128, 150);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  const timestamp = new Date().toLocaleString();
  const studentMeta = [
    settings.studentName ? `Student: ${settings.studentName}` : null,
    settings.rollNumber ? `Roll No: ${settings.rollNumber}` : null,
    `Generated: ${timestamp}`,
  ]
    .filter(Boolean)
    .join('   |   ');
  doc.text(studentMeta, 14, 28);

  y = 42;

  // Objective
  doc.setTextColor(38, 50, 56);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Objective', 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const objLines = doc.splitTextToSize(experiment.objective, pageWidth - 28);
  doc.text(objLines, 14, y);
  y += objLines.length * 4.5 + 4;

  // Input Observations Table
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Active Input Observations & Constants', 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    head: [['Parameter', 'Symbol', 'Value', 'Unit', 'Type']],
    body: experiment.fields.map((f) => [
      f.label,
      f.symbol,
      String(inputs[f.key] ?? '—'),
      f.unit,
      f.isConstant ? 'Constant' : 'Observed Input',
    ]),
    styles: { fontSize: 8.5, cellPadding: 2, textColor: [38, 50, 56] },
    headStyles: { fillColor: [244, 232, 200], textColor: [38, 50, 56], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 249, 246] },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Results Table
  if (result.metrics.length > 0) {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Calculated Results (4 Significant Figures)', 14, y);
    y += 3;

    autoTable(doc, {
      startY: y,
      head: [['Output Quantity', 'Symbol', 'Calculated Value', 'Unit']],
      body: result.metrics.map((m) => [m.label, m.symbol, m.formattedValue, m.unit]),
      styles: { fontSize: 8.5, cellPadding: 2, textColor: [38, 50, 56] },
      headStyles: { fillColor: [38, 50, 56], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [250, 249, 246] },
      margin: { left: 14, right: 14 },
    });

    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  // Formula & Calculation Steps
  if (result.formulas.length > 0) {
    if (y > 235) {
      doc.addPage();
      y = 18;
    }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Formulas & Step-by-Step Calculation', 14, y);
    y += 5;

    result.formulas.forEach((step) => {
      if (y > 260) {
        doc.addPage();
        y = 18;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(181, 138, 58);
      doc.text(step.title, 14, y);
      y += 4.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(38, 50, 56);
      step.calculationSteps.forEach((line) => {
        const wrapped = doc.splitTextToSize(`• ${line}`, pageWidth - 32);
        doc.text(wrapped, 16, y);
        y += wrapped.length * 4;
      });
      doc.setFont('helvetica', 'bold');
      doc.text(`Result: ${step.finalValue} (${step.unit})`, 16, y);
      y += 6;
    });
  }

  // Saved Observation Table
  if (observations.length > 0) {
    if (y > 225) {
      doc.addPage();
      y = 18;
    }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(38, 50, 56);
    doc.text(`Saved Observation Table (${observations.length} Readings)`, 14, y);
    y += 3;

    const inputCols = experiment.fields.filter((f) => !f.isConstant).slice(0, 5);
    const primaryOutKeys = result.metrics.filter((m) => m.isPrimary).slice(0, 4);

    autoTable(doc, {
      startY: y,
      head: [
        [
          'Run',
          ...inputCols.map((c) => `${c.symbol} (${c.unit})`),
          ...primaryOutKeys.map((o) => `${o.symbol}${o.unit !== '—' ? ` (${o.unit})` : ''}`),
        ],
      ],
      body: observations.map((obs) => [
        obs.label,
        ...inputCols.map((c) => String(obs.inputs[c.key] ?? '—')),
        ...primaryOutKeys.map((o) => {
          const m = obs.metrics.find((item) => item.key === o.key);
          return m ? m.formattedValue : '—';
        }),
      ]),
      styles: { fontSize: 8, cellPadding: 1.8, textColor: [38, 50, 56] },
      headStyles: { fillColor: [244, 232, 200], textColor: [38, 50, 56], fontStyle: 'bold' },
      margin: { left: 14, right: 14 },
    });

    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  // Embed Charts if rendered in DOM
  if (chartContainer) {
    const svgs = Array.from(
      chartContainer.querySelectorAll<SVGElement>('svg.recharts-surface')
    );
    for (const svg of svgs) {
      const pngUrl = await svgElementToPngDataUrl(svg);
      if (pngUrl) {
        if (y > 195) {
          doc.addPage();
          y = 18;
        }
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(38, 50, 56);
        doc.text('Performance / Calibration Graph', 14, y);
        y += 3;
        doc.addImage(pngUrl, 'PNG', 14, y, pageWidth - 28, 72);
        y += 78;
      }
    }
  }

  doc.save(`${experiment.slug}-lab-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
