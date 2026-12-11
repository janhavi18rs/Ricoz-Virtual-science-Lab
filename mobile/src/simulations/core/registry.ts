import { enzymeKineticsEngine } from '../biology/enzymeKineticsEngine';
import { titrationEngine } from '../chemistry/titrationEngine';
import { ohmsLawEngine } from '../physics/ohmsLawEngine';
import { pendulumEngine } from '../physics/pendulumEngine';
import {
  SimulationConfig,
  SimulationModule,
  SimulationParamValue,
  SimulationParams,
  SimulationState,
} from './types';

function createGenericFallbackModule(title = 'Custom Parameter Simulation'): SimulationModule {
  const defaultConfig: SimulationConfig = {
    visualType: 'generic',
    timeMode: 'continuous',
    defaultParameters: {
      stimulusLevel: 50,
      dampingCoeff: 0.2,
      active: true,
    },
    controls: [
      {
        key: 'stimulusLevel',
        label: 'Primary Input Variable',
        type: 'slider',
        unit: '%',
        min: 0,
        max: 100,
        step: 5,
        defaultValue: 50,
      },
      {
        key: 'dampingCoeff',
        label: 'Decay Constant',
        type: 'slider',
        unit: 's^-1',
        min: 0.05,
        max: 1.0,
        step: 0.05,
        defaultValue: 0.2,
      },
      {
        key: 'active',
        label: 'Reaction Enabled',
        type: 'toggle',
        defaultValue: true,
      },
    ],
    outputs: [
      { key: 'responseValue', label: 'Measured Response', unit: 'units', precision: 2 },
      { key: 'elapsedTimeS', label: 'Elapsed Time', unit: 's', precision: 1 },
    ],
    chart: {
      title: 'Response Trajectory vs Time',
      xKey: 'timeS',
      xLabel: 'Time (s)',
      yKey: 'responseValue',
      yLabel: 'Response (units)',
    },
  };

  const computeResponse = (params: SimulationParams, t: number): number => {
    const u = Number(params.stimulusLevel ?? 50);
    const k = Math.max(0.05, Number(params.dampingCoeff ?? 0.2));
    if (params.active === false) return 0;
    return u * (1 - Math.exp(-k * t));
  };

  return {
    key: 'generic-lab',
    subject: 'general',
    title,
    defaultConfig,
    createInitialState(initialParams?: SimulationParams, config?: SimulationConfig): SimulationState {
      const params: SimulationParams = {
        ...defaultConfig.defaultParameters,
        ...(config?.defaultParameters ?? {}),
        ...(initialParams ?? {}),
      };
      return {
        params,
        timeS: 0,
        stepCount: 0,
        outputs: { responseValue: 0, elapsedTimeS: 0 },
        history: [{ timeS: 0, responseValue: 0 }],
        internal: {},
        visualSnapshot: {
          kind: 'generic',
          title,
          primaryMetricLabel: 'Measured Response',
          primaryMetricValue: '0.00 units',
          progressPct: 0,
        },
      };
    },
    step(state: SimulationState, dtSeconds: number): SimulationState {
      const dt = Math.min(Math.max(dtSeconds, 0.02), 0.5);
      const nextTime = state.timeS + dt;
      const responseValue = computeResponse(state.params, nextTime);
      const u = Math.max(1, Number(state.params.stimulusLevel ?? 50));

      return {
        ...state,
        timeS: nextTime,
        stepCount: state.stepCount + 1,
        outputs: {
          responseValue: Number(responseValue.toFixed(2)),
          elapsedTimeS: Number(nextTime.toFixed(1)),
        },
        history: [
          ...state.history.slice(-199),
          { timeS: Number(nextTime.toFixed(2)), responseValue: Number(responseValue.toFixed(2)) },
        ],
        visualSnapshot: {
          kind: 'generic',
          title,
          primaryMetricLabel: 'Measured Response',
          primaryMetricValue: `${responseValue.toFixed(2)} units`,
          progressPct: Math.min(100, Math.round((responseValue / u) * 100)),
        },
      };
    },
    applyParamChange(
      state: SimulationState,
      key: string,
      value: SimulationParamValue
    ): SimulationState {
      const nextParams = { ...state.params, [key]: value };
      const responseValue = computeResponse(nextParams, state.timeS);
      return {
        ...state,
        params: nextParams,
        outputs: {
          ...state.outputs,
          responseValue: Number(responseValue.toFixed(2)),
        },
      };
    },
  };
}

const REGISTRY: Record<string, SimulationModule> = {
  [pendulumEngine.key]: pendulumEngine,
  [ohmsLawEngine.key]: ohmsLawEngine,
  [titrationEngine.key]: titrationEngine,
  [enzymeKineticsEngine.key]: enzymeKineticsEngine,
};

export function listRegisteredSimulationKeys(): string[] {
  return Object.keys(REGISTRY);
}

export function getSimulationModule(simulationKey?: string): SimulationModule | null {
  if (!simulationKey) return null;
  return REGISTRY[simulationKey] ?? null;
}

export function resolveSimulationModuleAndConfig(options: {
  simulationKey?: string;
  title?: string;
  simulationConfig?: Partial<SimulationConfig> | null;
}): {
  simulationModule: SimulationModule;
  config: SimulationConfig;
  isFallback: boolean;
} {
  const registered = getSimulationModule(options.simulationKey);
  const simulationModule = registered ?? createGenericFallbackModule(options.title);
  const base = simulationModule.defaultConfig;
  const dbCfg = options.simulationConfig ?? undefined;

  const config: SimulationConfig = {
    visualType: dbCfg?.visualType || base.visualType,
    timeMode: dbCfg?.timeMode || base.timeMode,
    controls:
      Array.isArray(dbCfg?.controls) && dbCfg.controls.length > 0 ? dbCfg.controls : base.controls,
    outputs:
      Array.isArray(dbCfg?.outputs) && dbCfg.outputs.length > 0 ? dbCfg.outputs : base.outputs,
    chart: dbCfg?.chart || base.chart,
    defaultParameters: {
      ...base.defaultParameters,
      ...(dbCfg?.defaultParameters ?? {}),
    },
  };

  return {
    simulationModule,
    config,
    isFallback: !registered,
  };
}
