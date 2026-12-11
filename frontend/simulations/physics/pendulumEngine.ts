import {
  PendulumVisualSnapshot,
  SimulationConfig,
  SimulationModule,
  SimulationParamValue,
  SimulationParams,
  SimulationState,
} from '../core/types';
import { sanitizeControlParam, sanitizeParamsForConfig } from '../core/validation';

const AIR_DAMPING_COEFF = 0.045;
const MAX_HISTORY_POINTS = 240;

export function computeTheoreticalPeriodS(
  lengthM: number,
  gravity: number,
  initialAngleDeg: number
): number {
  const safeLength = Math.max(0.1, lengthM);
  const safeGravity = Math.max(0.5, gravity);
  const theta0 = (Math.abs(initialAngleDeg) * Math.PI) / 180;
  // Harmonic period plus first two nonlinear large-angle elliptic integral terms
  const correction =
    1 + (1 / 16) * theta0 * theta0 + (11 / 3072) * Math.pow(theta0, 4);
  return 2 * Math.PI * Math.sqrt(safeLength / safeGravity) * correction;
}

export function computePendulumEnergyJ(
  massKg: number,
  lengthM: number,
  gravity: number,
  angleRad: number,
  angularVelocityRadS: number
): number {
  const speed = lengthM * angularVelocityRadS;
  const kinetic = 0.5 * massKg * speed * speed;
  const potential = massKg * gravity * lengthM * (1 - Math.cos(angleRad));
  return kinetic + potential;
}

function getNumericParam(params: SimulationParams, key: string, fallback: number): number {
  const val = Number(params[key]);
  return Number.isFinite(val) ? val : fallback;
}

function rk4Step(
  theta: number,
  omega: number,
  lengthM: number,
  gravity: number,
  damping: number,
  dt: number
): { theta: number; omega: number } {
  const accel = (t: number, w: number) => -(gravity / lengthM) * Math.sin(t) - damping * w;

  const k1t = omega;
  const k1w = accel(theta, omega);

  const k2t = omega + 0.5 * dt * k1w;
  const k2w = accel(theta + 0.5 * dt * k1t, omega + 0.5 * dt * k1w);

  const k3t = omega + 0.5 * dt * k2w;
  const k3w = accel(theta + 0.5 * dt * k2t, omega + 0.5 * dt * k2w);

  const k4t = omega + dt * k3w;
  const k4w = accel(theta + dt * k3t, omega + dt * k3w);

  return {
    theta: theta + (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t),
    omega: omega + (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w),
  };
}

function buildVisualSnapshot(
  params: SimulationParams,
  angleRad: number,
  angularVelocityRadS: number,
  oscillations: number
): PendulumVisualSnapshot {
  return {
    kind: 'pendulum',
    angleRad,
    angularVelocityRadS,
    lengthM: getNumericParam(params, 'lengthM', 1.2),
    massKg: getNumericParam(params, 'massKg', 1.0),
    gravity: getNumericParam(params, 'gravity', 9.81),
    oscillations,
    airDamping: Boolean(params.airDamping),
  };
}

export const pendulumDefaultConfig: SimulationConfig = {
  visualType: 'pendulum',
  timeMode: 'continuous',
  defaultParameters: {
    lengthM: 1.2,
    massKg: 1.0,
    gravity: 9.81,
    initialAngleDeg: 25,
    airDamping: false,
  },
  controls: [
    {
      key: 'lengthM',
      label: 'Pendulum Length',
      type: 'slider',
      unit: 'm',
      min: 0.3,
      max: 2.5,
      step: 0.05,
      defaultValue: 1.2,
    },
    {
      key: 'massKg',
      label: 'Bob Mass',
      type: 'slider',
      unit: 'kg',
      min: 0.2,
      max: 3.0,
      step: 0.1,
      defaultValue: 1.0,
    },
    {
      key: 'gravity',
      label: 'Gravitational Field',
      type: 'select',
      unit: 'm/s^2',
      defaultValue: 9.81,
      options: [
        { label: 'Earth (9.81 m/s^2)', value: 9.81 },
        { label: 'Moon (1.62 m/s^2)', value: 1.62 },
        { label: 'Mars (3.71 m/s^2)', value: 3.71 },
        { label: 'Jupiter (24.79 m/s^2)', value: 24.79 },
      ],
    },
    {
      key: 'initialAngleDeg',
      label: 'Release Angle',
      type: 'slider',
      unit: 'deg',
      min: 5,
      max: 60,
      step: 1,
      defaultValue: 25,
    },
    {
      key: 'airDamping',
      label: 'Air Resistance Damping',
      type: 'toggle',
      defaultValue: false,
    },
  ],
  outputs: [
    { key: 'measuredPeriodS', label: 'Measured Period (T)', unit: 's', precision: 3 },
    { key: 'theoreticalPeriodS', label: 'Theoretical Period', unit: 's', precision: 3 },
    { key: 'oscillations', label: 'Completed Cycles', unit: 'cycles', precision: 0 },
    { key: 'totalEnergyJ', label: 'Mechanical Energy', unit: 'J', precision: 3 },
  ],
  chart: {
    title: 'Angular Displacement vs Time',
    xKey: 'timeS',
    xLabel: 'Time (s)',
    yKey: 'angleDeg',
    yLabel: 'Angle (deg)',
  },
};

export const pendulumEngine: SimulationModule = {
  key: 'pendulum-gravity',
  subject: 'physics',
  title: 'Simple Pendulum & Gravity Lab',
  defaultConfig: pendulumDefaultConfig,

  createInitialState(initialParams?: SimulationParams, config?: SimulationConfig): SimulationState {
    const activeConfig = config ?? pendulumDefaultConfig;
    const params = sanitizeParamsForConfig(activeConfig, {
      ...pendulumDefaultConfig.defaultParameters,
      ...(config?.defaultParameters ?? {}),
      ...(initialParams ?? {}),
    });
    const lengthM = getNumericParam(params, 'lengthM', 1.2);
    const massKg = getNumericParam(params, 'massKg', 1.0);
    const gravity = getNumericParam(params, 'gravity', 9.81);
    const initialAngleDeg = getNumericParam(params, 'initialAngleDeg', 25);

    const angleRad = (initialAngleDeg * Math.PI) / 180;
    const theoreticalPeriodS = computeTheoreticalPeriodS(lengthM, gravity, initialAngleDeg);
    const totalEnergyJ = computePendulumEnergyJ(massKg, lengthM, gravity, angleRad, 0);

    return {
      params,
      timeS: 0,
      stepCount: 0,
      outputs: {
        measuredPeriodS: 0,
        theoreticalPeriodS: Number(theoreticalPeriodS.toFixed(3)),
        oscillations: 0,
        totalEnergyJ: Number(totalEnergyJ.toFixed(3)),
      },
      history: [
        {
          timeS: 0,
          angleDeg: Number(initialAngleDeg.toFixed(2)),
          energyJ: Number(totalEnergyJ.toFixed(4)),
        },
      ],
      internal: {
        angleRad,
        angularVelocityRadS: 0,
        oscillations: 0,
        lastPosCrossTimeS: -1,
        measuredPeriodS: 0,
      },
      visualSnapshot: buildVisualSnapshot(params, angleRad, 0, 0),
    };
  },

  step(state: SimulationState, dtSeconds: number): SimulationState {
    const dt = Math.min(Math.max(dtSeconds, 0.001), 0.05);
    const subSteps = Math.max(1, Math.ceil(dt / 0.01));
    const subDt = dt / subSteps;

    const lengthM = Math.max(0.1, getNumericParam(state.params, 'lengthM', 1.2));
    const massKg = Math.max(0.05, getNumericParam(state.params, 'massKg', 1.0));
    const gravity = Math.max(0.5, getNumericParam(state.params, 'gravity', 9.81));
    const initialAngleDeg = getNumericParam(state.params, 'initialAngleDeg', 25);
    const damping = state.params.airDamping ? AIR_DAMPING_COEFF : 0;

    let theta = Number(state.internal.angleRad ?? 0);
    let omega = Number(state.internal.angularVelocityRadS ?? 0);
    let oscillations = Number(state.internal.oscillations ?? 0);
    let lastPosCrossTimeS = Number(state.internal.lastPosCrossTimeS ?? -1);
    let measuredPeriodS = Number(state.internal.measuredPeriodS ?? 0);
    let currentTime = state.timeS;

    for (let i = 0; i < subSteps; i += 1) {
      const prevTheta = theta;
      const next = rk4Step(theta, omega, lengthM, gravity, damping, subDt);
      theta = next.theta;
      omega = next.omega;
      const prevTime = currentTime;
      currentTime += subDt;

      // Detect positive-going equilibrium crossing (theta crosses from <= 0 to > 0)
      if (prevTheta <= 0 && theta > 0 && theta !== prevTheta) {
        const fraction = -prevTheta / (theta - prevTheta);
        const crossTime = prevTime + fraction * subDt;
        if (lastPosCrossTimeS >= 0) {
          measuredPeriodS = crossTime - lastPosCrossTimeS;
          oscillations += 1;
        }
        lastPosCrossTimeS = crossTime;
      }
    }

    const angleDeg = (theta * 180) / Math.PI;
    const theoreticalPeriodS = computeTheoreticalPeriodS(lengthM, gravity, initialAngleDeg);
    const totalEnergyJ = computePendulumEnergyJ(massKg, lengthM, gravity, theta, omega);

    const nextHistory = [
      ...state.history.slice(-(MAX_HISTORY_POINTS - 1)),
      {
        timeS: Number(currentTime.toFixed(3)),
        angleDeg: Number(angleDeg.toFixed(2)),
        energyJ: Number(totalEnergyJ.toFixed(4)),
      },
    ];

    return {
      ...state,
      timeS: currentTime,
      stepCount: state.stepCount + 1,
      outputs: {
        measuredPeriodS: Number(measuredPeriodS.toFixed(3)),
        theoreticalPeriodS: Number(theoreticalPeriodS.toFixed(3)),
        oscillations,
        totalEnergyJ: Number(totalEnergyJ.toFixed(3)),
      },
      history: nextHistory,
      internal: {
        angleRad: theta,
        angularVelocityRadS: omega,
        oscillations,
        lastPosCrossTimeS,
        measuredPeriodS,
      },
      visualSnapshot: buildVisualSnapshot(state.params, theta, omega, oscillations),
    };
  },

  applyParamChange(
    state: SimulationState,
    key: string,
    value: SimulationParamValue
  ): SimulationState {
    const sanitized = sanitizeControlParam(pendulumDefaultConfig, key, value);
    const nextParams: SimulationParams = { ...state.params, [key]: sanitized };
    // Changing release angle or reset-sensitive geometry starts cleanly when at t=0;
    // updating length, gravity, or mass mid-swing updates theoretical period & energy cleanly.
    if (key === 'initialAngleDeg' || state.timeS === 0) {
      return pendulumEngine.createInitialState(nextParams);
    }

    const lengthM = Math.max(0.1, getNumericParam(nextParams, 'lengthM', 1.2));
    const massKg = Math.max(0.05, getNumericParam(nextParams, 'massKg', 1.0));
    const gravity = Math.max(0.5, getNumericParam(nextParams, 'gravity', 9.81));
    const initialAngleDeg = getNumericParam(nextParams, 'initialAngleDeg', 25);
    const theta = Number(state.internal.angleRad ?? 0);
    const omega = Number(state.internal.angularVelocityRadS ?? 0);
    const oscillations = Number(state.internal.oscillations ?? 0);

    const theoreticalPeriodS = computeTheoreticalPeriodS(lengthM, gravity, initialAngleDeg);
    const totalEnergyJ = computePendulumEnergyJ(massKg, lengthM, gravity, theta, omega);

    return {
      ...state,
      params: nextParams,
      outputs: {
        ...state.outputs,
        theoreticalPeriodS: Number(theoreticalPeriodS.toFixed(3)),
        totalEnergyJ: Number(totalEnergyJ.toFixed(3)),
      },
      visualSnapshot: buildVisualSnapshot(nextParams, theta, omega, oscillations),
    };
  },
};
