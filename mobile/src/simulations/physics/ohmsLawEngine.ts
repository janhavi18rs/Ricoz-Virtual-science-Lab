import {
  CircuitVisualSnapshot,
  SimulationConfig,
  SimulationModule,
  SimulationParamValue,
  SimulationParams,
  SimulationState,
} from '../core/types';
import { sanitizeControlParam, sanitizeParamsForConfig } from '../core/validation';

export interface CircuitSolution {
  circuitMode: 'series' | 'parallel';
  equivalentResistanceOhm: number;
  totalCurrentA: number;
  i1A: number;
  i2A: number;
  v1DropV: number;
  v2DropV: number;
  powerW: number;
}

export function solveDcCircuit(
  circuitMode: 'series' | 'parallel',
  voltageV: number,
  r1Ohm: number,
  r2Ohm: number,
  switchClosed: boolean
): CircuitSolution {
  const safeR1 = Math.max(1, r1Ohm);
  const safeR2 = Math.max(1, r2Ohm);
  const safeV = Math.max(0, voltageV);

  const equivalentResistanceOhm =
    circuitMode === 'series' ? safeR1 + safeR2 : (safeR1 * safeR2) / (safeR1 + safeR2);

  if (!switchClosed) {
    return {
      circuitMode,
      equivalentResistanceOhm,
      totalCurrentA: 0,
      i1A: 0,
      i2A: 0,
      v1DropV: 0,
      v2DropV: 0,
      powerW: 0,
    };
  }

  if (circuitMode === 'series') {
    const totalCurrentA = safeV / equivalentResistanceOhm;
    return {
      circuitMode,
      equivalentResistanceOhm,
      totalCurrentA,
      i1A: totalCurrentA,
      i2A: totalCurrentA,
      v1DropV: totalCurrentA * safeR1,
      v2DropV: totalCurrentA * safeR2,
      powerW: safeV * totalCurrentA,
    };
  }

  const i1A = safeV / safeR1;
  const i2A = safeV / safeR2;
  const totalCurrentA = i1A + i2A;
  return {
    circuitMode,
    equivalentResistanceOhm,
    totalCurrentA,
    i1A,
    i2A,
    v1DropV: safeV,
    v2DropV: safeV,
    powerW: safeV * totalCurrentA,
  };
}

function getNumeric(params: SimulationParams, key: string, fallback: number): number {
  const val = Number(params[key]);
  return Number.isFinite(val) ? val : fallback;
}

function evaluateParams(params: SimulationParams): {
  circuitMode: 'series' | 'parallel';
  voltageV: number;
  r1Ohm: number;
  r2Ohm: number;
  switchClosed: boolean;
  solution: CircuitSolution;
  snapshot: CircuitVisualSnapshot;
} {
  const circuitMode = params.circuitMode === 'parallel' ? 'parallel' : 'series';
  const voltageV = getNumeric(params, 'voltageV', 12);
  const r1Ohm = getNumeric(params, 'r1Ohm', 10);
  const r2Ohm = getNumeric(params, 'r2Ohm', 20);
  const switchClosed = params.switchClosed !== false;
  const solution = solveDcCircuit(circuitMode, voltageV, r1Ohm, r2Ohm, switchClosed);

  return {
    circuitMode,
    voltageV,
    r1Ohm,
    r2Ohm,
    switchClosed,
    solution,
    snapshot: {
      kind: 'circuit',
      circuitMode,
      voltageV,
      r1Ohm,
      r2Ohm,
      switchClosed,
      totalCurrentA: solution.totalCurrentA,
      i1A: solution.i1A,
      i2A: solution.i2A,
      equivalentResistanceOhm: solution.equivalentResistanceOhm,
      powerW: solution.powerW,
    },
  };
}

export const ohmsLawDefaultConfig: SimulationConfig = {
  visualType: 'circuit',
  timeMode: 'step',
  defaultParameters: {
    circuitMode: 'series',
    voltageV: 12,
    r1Ohm: 10,
    r2Ohm: 20,
    switchClosed: true,
  },
  controls: [
    {
      key: 'circuitMode',
      label: 'Circuit Topology',
      type: 'select',
      defaultValue: 'series',
      options: [
        { label: 'Series (R1 + R2)', value: 'series' },
        { label: 'Parallel (R1 || R2)', value: 'parallel' },
      ],
    },
    {
      key: 'voltageV',
      label: 'DC Supply Voltage',
      type: 'slider',
      unit: 'V',
      min: 0,
      max: 24,
      step: 0.5,
      defaultValue: 12,
    },
    {
      key: 'r1Ohm',
      label: 'Resistor R1',
      type: 'slider',
      unit: 'Ohm',
      min: 5,
      max: 100,
      step: 1,
      defaultValue: 10,
    },
    {
      key: 'r2Ohm',
      label: 'Resistor R2',
      type: 'slider',
      unit: 'Ohm',
      min: 5,
      max: 100,
      step: 1,
      defaultValue: 20,
    },
    {
      key: 'switchClosed',
      label: 'Circuit Switch Closed',
      type: 'toggle',
      defaultValue: true,
    },
  ],
  outputs: [
    { key: 'equivalentResistanceOhm', label: 'Equivalent Resistance', unit: 'Ohm', precision: 2 },
    { key: 'totalCurrentA', label: 'Total Current (I)', unit: 'A', precision: 3 },
    { key: 'powerW', label: 'Dissipated Power (P)', unit: 'W', precision: 2 },
    { key: 'v1DropV', label: 'Voltage Drop V1', unit: 'V', precision: 2 },
  ],
  chart: {
    title: 'I-V Characteristic Points (Logged Voltage vs Current)',
    xKey: 'voltageV',
    xLabel: 'Voltage (V)',
    yKey: 'totalCurrentA',
    yLabel: 'Current (A)',
  },
};

export const ohmsLawEngine: SimulationModule = {
  key: 'ohms-law-circuit',
  subject: 'physics',
  title: "Ohm's Law & DC Circuits Lab",
  defaultConfig: ohmsLawDefaultConfig,

  createInitialState(initialParams?: SimulationParams, config?: SimulationConfig): SimulationState {
    const activeConfig = config ?? ohmsLawDefaultConfig;
    const params = sanitizeParamsForConfig(activeConfig, {
      ...ohmsLawDefaultConfig.defaultParameters,
      ...(config?.defaultParameters ?? {}),
      ...(initialParams ?? {}),
    });
    const evaluated = evaluateParams(params);
    return {
      params,
      timeS: 0,
      stepCount: 0,
      outputs: {
        equivalentResistanceOhm: Number(evaluated.solution.equivalentResistanceOhm.toFixed(2)),
        totalCurrentA: Number(evaluated.solution.totalCurrentA.toFixed(3)),
        powerW: Number(evaluated.solution.powerW.toFixed(2)),
        v1DropV: Number(evaluated.solution.v1DropV.toFixed(2)),
      },
      history: [
        {
          voltageV: evaluated.voltageV,
          totalCurrentA: Number(evaluated.solution.totalCurrentA.toFixed(4)),
        },
      ],
      internal: {
        i1A: evaluated.solution.i1A,
        i2A: evaluated.solution.i2A,
      },
      visualSnapshot: evaluated.snapshot,
    };
  },

  step(state: SimulationState, dtSeconds: number): SimulationState {
    const evaluated = evaluateParams(state.params);
    return {
      ...state,
      timeS: state.timeS + Math.max(0.05, dtSeconds),
      stepCount: state.stepCount + 1,
      visualSnapshot: evaluated.snapshot,
    };
  },

  applyParamChange(
    state: SimulationState,
    key: string,
    value: SimulationParamValue
  ): SimulationState {
    const sanitized = sanitizeControlParam(ohmsLawDefaultConfig, key, value);
    const nextParams: SimulationParams = { ...state.params, [key]: sanitized };
    const evaluated = evaluateParams(nextParams);

    const point = {
      voltageV: evaluated.voltageV,
      totalCurrentA: Number(evaluated.solution.totalCurrentA.toFixed(4)),
    };

    const nextHistory =
      key === 'voltageV' || key === 'circuitMode' || key === 'r1Ohm' || key === 'r2Ohm'
        ? [...state.history.slice(-99), point]
        : state.history;

    return {
      ...state,
      params: nextParams,
      stepCount: state.stepCount + 1,
      outputs: {
        equivalentResistanceOhm: Number(evaluated.solution.equivalentResistanceOhm.toFixed(2)),
        totalCurrentA: Number(evaluated.solution.totalCurrentA.toFixed(3)),
        powerW: Number(evaluated.solution.powerW.toFixed(2)),
        v1DropV: Number(evaluated.solution.v1DropV.toFixed(2)),
      },
      history: nextHistory,
      internal: {
        i1A: evaluated.solution.i1A,
        i2A: evaluated.solution.i2A,
      },
      visualSnapshot: evaluated.snapshot,
    };
  },
};
