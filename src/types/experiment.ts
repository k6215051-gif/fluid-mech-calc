export type ExperimentCategory =
  | 'Pipe Flow'
  | 'Flow Measurement'
  | 'Impact of Jet'
  | 'Machines'
  | 'Demonstrations'
  | 'Reference';

export type ValidationSeverity = 'error' | 'warning' | 'info';

export interface ValidationIssue {
  id: string;
  severity: ValidationSeverity;
  field?: string;
  message: string;
}

export interface FormulaVariable {
  symbol: string;
  latexSymbol: string;
  description: string;
  unit: string;
  value?: string;
}

export interface FormulaStep {
  id: string;
  title: string;
  equationLatex: string;
  substitutedLatex: string;
  calculationSteps: string[];
  variables: FormulaVariable[];
  finalValue: string;
  unit: string;
  notes?: string;
}

export interface OutputMetric {
  key: string;
  label: string;
  symbol: string;
  value: number | string | null;
  formattedValue: string;
  unit: string;
  isPrimary?: boolean;
  status?: 'normal' | 'success' | 'warning' | 'error';
  description?: string;
}

export interface CalculationResult {
  valid: boolean;
  outputs: Record<string, number | string | null>;
  metrics: OutputMetric[];
  formulas: FormulaStep[];
  issues: ValidationIssue[];
  summaryLabel: string;
  summaryValue: string;
}

export interface FieldDefinition {
  key: string;
  label: string;
  symbol: string;
  unit: string;
  type: 'number' | 'select';
  step?: number | 'any';
  min?: number;
  max?: number;
  options?: Array<{ label: string; value: string | number }>;
  presets?: Array<{ label: string; value: number }>;
  helperText?: string;
  isConstant?: boolean;
  placeholder?: string;
}

export interface ChartSeriesConfig {
  dataKey: string;
  name: string;
  color: string;
  type?: 'line' | 'scatter' | 'reference';
  yAxisId?: string;
}

export interface ExperimentChartSpec {
  id: string;
  title: string;
  subtitle?: string;
  xKey: string;
  xLabel: string;
  xUnit: string;
  yLabel: string;
  yUnit: string;
  series: ChartSeriesConfig[];
  chartType: 'scatter-line' | 'line' | 'bar';
  referenceLines?: Array<{
    y?: number;
    x?: number;
    label: string;
    color: string;
  }>;
  idealDiagonal?: boolean;
}

export interface ExperimentDefinition {
  id: string;
  slug: string;
  numberLabel: string;
  title: string;
  shortTitle: string;
  category: ExperimentCategory;
  route: string;
  objective: string;
  description: string;
  isDemonstration?: boolean;
  isReference?: boolean;
  fields: FieldDefinition[];
  defaultValues: Record<string, number | string>;
  calculate: (inputs: Record<string, number | string>) => CalculationResult;
  charts: ExperimentChartSpec[];
  primaryMetricKey: string;
  primaryMetricLabel: string;
  primaryMetricUnit: string;
}

export interface ObservationRecord {
  id: string;
  experimentId: string;
  experimentTitle: string;
  createdAt: string;
  updatedAt: string;
  label: string;
  isPlaceholderDerived: boolean;
  inputs: Record<string, number | string>;
  outputs: Record<string, number | string | null>;
  metrics: OutputMetric[];
  issues: ValidationIssue[];
  notes?: string;
}

export interface CalculationHistoryEntry {
  id: string;
  experimentId: string;
  experimentTitle: string;
  category: ExperimentCategory;
  timestamp: string;
  inputs: Record<string, number | string>;
  summaryLabel: string;
  summaryValue: string;
  hasWarnings: boolean;
  hasErrors: boolean;
  issueMessages: string[];
}

export interface LabSettings {
  labName: string;
  departmentName: string;
  studentName: string;
  rollNumber: string;
  significantFigures: number;
  showIllustrativeBadges: boolean;
}
