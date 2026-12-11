export type SimulationControlType = 'slider' | 'toggle' | 'select' | 'button';

export type SimulationTimeMode = 'continuous' | 'step';

export type SimulationVisualType =
  | 'pendulum'
  | 'titration'
  | 'enzyme'
  | 'circuit'
  | 'generic';

export type SimulationParamValue = string | number | boolean;

export type SimulationParams = Record<string, SimulationParamValue>;

export type SimulationOutputValues = Record<string, string | number>;

export interface SimulationControlOption {
  label: string;
  value: string | number;
}

export interface SimulationControlConfig {
  key: string;
  label: string;
  type: SimulationControlType;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: SimulationParamValue;
  options?: SimulationControlOption[];
  actionKey?: string;
  actionPayload?: Record<string, unknown>;
}

export interface SimulationOutputConfig {
  key: string;
  label: string;
  unit?: string;
  precision?: number;
}

export interface SimulationChartConfig {
  title: string;
  xKey: string;
  xLabel: string;
  yKey: string;
  yLabel: string;
}

export interface SimulationConfig {
  visualType: SimulationVisualType | string;
  timeMode: SimulationTimeMode;
  controls: SimulationControlConfig[];
  outputs: SimulationOutputConfig[];
  chart?: SimulationChartConfig;
  defaultParameters: SimulationParams;
}

export interface SimulationDataPoint {
  [key: string]: number;
}

export type PendulumVisualSnapshot = {
  kind: 'pendulum';
  angleRad: number;
  angularVelocityRadS: number;
  lengthM: number;
  massKg: number;
  gravity: number;
  oscillations: number;
  airDamping: boolean;
};

export type TitrationVisualSnapshot = {
  kind: 'titration';
  addedVolumeMl: number;
  acidVolumeMl: number;
  acidMolarity: number;
  baseMolarity: number;
  pH: number;
  indicator: 'phenolphthalein' | 'bromothymol_blue' | 'methyl_orange';
  flaskColorHex: string;
  dropActive: boolean;
  stirrerOn: boolean;
  equivalenceVolumeMl: number;
};

export type EnzymeVisualSnapshot = {
  kind: 'enzyme';
  temperatureC: number;
  pH: number;
  substrateMm: number;
  heatShocked: boolean;
  nativeFraction: number;
  oxygenRateMlPerMin: number;
  totalOxygenMl: number;
  enzymeState: string;
};

export type CircuitVisualSnapshot = {
  kind: 'circuit';
  circuitMode: 'series' | 'parallel';
  voltageV: number;
  r1Ohm: number;
  r2Ohm: number;
  switchClosed: boolean;
  totalCurrentA: number;
  i1A: number;
  i2A: number;
  equivalentResistanceOhm: number;
  powerW: number;
};

export type GenericVisualSnapshot = {
  kind: 'generic';
  title: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  progressPct: number;
};

export type SimulationVisualSnapshot =
  | PendulumVisualSnapshot
  | TitrationVisualSnapshot
  | EnzymeVisualSnapshot
  | CircuitVisualSnapshot
  | GenericVisualSnapshot;

export interface SimulationState {
  params: SimulationParams;
  timeS: number;
  stepCount: number;
  outputs: SimulationOutputValues;
  history: SimulationDataPoint[];
  internal: Record<string, number | string | boolean>;
  visualSnapshot: SimulationVisualSnapshot;
  statusMessage?: string;
}

export interface SimulationModule {
  key: string;
  subject: 'physics' | 'chemistry' | 'biology' | 'general';
  title: string;
  defaultConfig: SimulationConfig;
  createInitialState: (
    initialParams?: SimulationParams,
    config?: SimulationConfig
  ) => SimulationState;
  step: (state: SimulationState, dtSeconds: number) => SimulationState;
  applyParamChange: (
    state: SimulationState,
    key: string,
    value: SimulationParamValue
  ) => SimulationState;
  dispatchAction?: (
    state: SimulationState,
    actionKey: string,
    payload?: Record<string, unknown>
  ) => SimulationState;
}
