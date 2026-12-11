import {
  EnzymeVisualSnapshot,
  SimulationConfig,
  SimulationModule,
  SimulationParamValue,
  SimulationParams,
  SimulationState,
} from '../core/types';
import { sanitizeControlParam, sanitizeParamsForConfig } from '../core/validation';

const V_BASE_ML_MIN = 42.0;
const KM_MM = 15.0;
const TM_C = 52.0;
const UNFOLD_WIDTH_C = 3.5;
const PKA1 = 5.2;
const PKA2 = 8.8;
const MAX_HISTORY_POINTS = 240;

export function computeCatalaseRates(
  temperatureC: number,
  pH: number,
  substrateMm: number,
  heatShocked: boolean
): {
  nativeFraction: number;
  oxygenRateMlPerMin: number;
  enzymeState: string;
} {
  // Thermal unfolding / irreversible heat-shock denaturation
  const nativeFraction = heatShocked
    ? 0
    : 1 / (1 + Math.exp((temperatureC - TM_C) / UNFOLD_WIDTH_C));

  // Q10 = 2.0 relative to 25 C
  const q10Factor = Math.pow(2, (temperatureC - 25) / 10);

  // Diprotic active-site ionization normalized to peak = 1.0 at pH = (pKa1 + pKa2)/2 = 7.0
  const peakFactor = 1 + 2 * Math.pow(10, (PKA1 - PKA2) / 2);
  const pHFactor =
    peakFactor / (1 + Math.pow(10, PKA1 - pH) + Math.pow(10, pH - PKA2));

  // Michaelis-Menten saturation kinetics
  const safeSub = Math.max(0, substrateMm);
  const mmFactor = safeSub / (KM_MM + safeSub);

  const oxygenRateMlPerMin = V_BASE_ML_MIN * q10Factor * nativeFraction * pHFactor * mmFactor;

  let enzymeState = 'Active';
  if (heatShocked || nativeFraction < 0.1) {
    enzymeState = 'Denatured (Inactive)';
  } else if (nativeFraction < 0.6) {
    enzymeState = 'Partially Denaturing';
  } else if (pHFactor < 0.25) {
    enzymeState = 'pH Inhibited';
  } else if (temperatureC < 15) {
    enzymeState = 'Cold-Slowed';
  }

  return {
    nativeFraction,
    oxygenRateMlPerMin,
    enzymeState,
  };
}

function buildSnapshot(
  params: SimulationParams,
  totalOxygenMl: number
): {
  nativeFraction: number;
  oxygenRateMlPerMin: number;
  enzymeState: string;
  snapshot: EnzymeVisualSnapshot;
} {
  const temperatureC = Number(params.temperatureC ?? 37);
  const pH = Number(params.pH ?? 7.0);
  const substrateMm = Number(params.substrateMm ?? 30);
  const heatShocked = Boolean(params.heatShocked);

  const rates = computeCatalaseRates(temperatureC, pH, substrateMm, heatShocked);

  return {
    ...rates,
    snapshot: {
      kind: 'enzyme',
      temperatureC,
      pH,
      substrateMm,
      heatShocked,
      nativeFraction: rates.nativeFraction,
      oxygenRateMlPerMin: rates.oxygenRateMlPerMin,
      totalOxygenMl,
      enzymeState: rates.enzymeState,
    },
  };
}

export const enzymeDefaultConfig: SimulationConfig = {
  visualType: 'enzyme',
  timeMode: 'continuous',
  defaultParameters: {
    temperatureC: 37,
    pH: 7.0,
    substrateMm: 30,
    heatShocked: false,
  },
  controls: [
    {
      key: 'temperatureC',
      label: 'Bath Temperature',
      type: 'slider',
      unit: 'C',
      min: 5,
      max: 80,
      step: 1,
      defaultValue: 37,
    },
    {
      key: 'pH',
      label: 'Buffer pH',
      type: 'slider',
      unit: '',
      min: 2.0,
      max: 11.0,
      step: 0.2,
      defaultValue: 7.0,
    },
    {
      key: 'substrateMm',
      label: 'H2O2 Substrate',
      type: 'slider',
      unit: 'mM',
      min: 5,
      max: 100,
      step: 5,
      defaultValue: 30,
    },
    {
      key: 'heatShocked',
      label: 'Boiled / Heat-Shocked Enzyme Control',
      type: 'toggle',
      defaultValue: false,
    },
  ],
  outputs: [
    { key: 'oxygenRateMlPerMin', label: 'O2 Evolution Rate', unit: 'mL/min', precision: 2 },
    { key: 'totalOxygenMl', label: 'Total O2 Collected', unit: 'mL', precision: 2 },
    { key: 'nativeFractionPct', label: 'Native Folded Enzyme', unit: '%', precision: 1 },
    { key: 'enzymeState', label: 'Catalase State' },
  ],
  chart: {
    title: 'Cumulative Oxygen Gas Evolved vs Time',
    xKey: 'timeS',
    xLabel: 'Time (s)',
    yKey: 'totalOxygenMl',
    yLabel: 'Total O2 (mL)',
  },
};

export const enzymeKineticsEngine: SimulationModule = {
  key: 'enzyme-kinetics',
  subject: 'biology',
  title: 'Catalase Enzyme Kinetics Lab',
  defaultConfig: enzymeDefaultConfig,

  createInitialState(initialParams?: SimulationParams, config?: SimulationConfig): SimulationState {
    const activeConfig = config ?? enzymeDefaultConfig;
    const params = sanitizeParamsForConfig(activeConfig, {
      ...enzymeDefaultConfig.defaultParameters,
      ...(config?.defaultParameters ?? {}),
      ...(initialParams ?? {}),
    });
    const evaluated = buildSnapshot(params, 0);

    return {
      params,
      timeS: 0,
      stepCount: 0,
      outputs: {
        oxygenRateMlPerMin: Number(evaluated.oxygenRateMlPerMin.toFixed(2)),
        totalOxygenMl: 0,
        nativeFractionPct: Number((evaluated.nativeFraction * 100).toFixed(1)),
        enzymeState: evaluated.enzymeState,
      },
      history: [{ timeS: 0, totalOxygenMl: 0 }],
      internal: { totalOxygenMl: 0 },
      visualSnapshot: evaluated.snapshot,
    };
  },

  step(state: SimulationState, dtSeconds: number): SimulationState {
    const dt = Math.min(Math.max(dtSeconds, 0.01), 0.5);
    const prevO2 = Number(state.internal.totalOxygenMl ?? 0);
    const evaluated = buildSnapshot(state.params, prevO2);
    const nextO2 = prevO2 + (evaluated.oxygenRateMlPerMin / 60) * dt;
    const nextTime = state.timeS + dt;

    return {
      ...state,
      timeS: nextTime,
      stepCount: state.stepCount + 1,
      outputs: {
        oxygenRateMlPerMin: Number(evaluated.oxygenRateMlPerMin.toFixed(2)),
        totalOxygenMl: Number(nextO2.toFixed(2)),
        nativeFractionPct: Number((evaluated.nativeFraction * 100).toFixed(1)),
        enzymeState: evaluated.enzymeState,
      },
      history: [
        ...state.history.slice(-(MAX_HISTORY_POINTS - 1)),
        {
          timeS: Number(nextTime.toFixed(2)),
          totalOxygenMl: Number(nextO2.toFixed(2)),
        },
      ],
      internal: { totalOxygenMl: nextO2 },
      visualSnapshot: {
        ...evaluated.snapshot,
        totalOxygenMl: nextO2,
      },
    };
  },

  applyParamChange(
    state: SimulationState,
    key: string,
    value: SimulationParamValue
  ): SimulationState {
    const sanitized = sanitizeControlParam(enzymeDefaultConfig, key, value);
    const nextParams: SimulationParams = { ...state.params, [key]: sanitized };
    const totalO2 = Number(state.internal.totalOxygenMl ?? 0);
    const evaluated = buildSnapshot(nextParams, totalO2);

    return {
      ...state,
      params: nextParams,
      outputs: {
        ...state.outputs,
        oxygenRateMlPerMin: Number(evaluated.oxygenRateMlPerMin.toFixed(2)),
        nativeFractionPct: Number((evaluated.nativeFraction * 100).toFixed(1)),
        enzymeState: evaluated.enzymeState,
      },
      visualSnapshot: evaluated.snapshot,
    };
  },
};
