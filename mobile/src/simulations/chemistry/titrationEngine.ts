import {
  SimulationConfig,
  SimulationModule,
  SimulationParamValue,
  SimulationParams,
  SimulationState,
  TitrationVisualSnapshot,
} from '../core/types';
import { sanitizeControlParam, sanitizeParamsForConfig } from '../core/validation';

const KW = 1.0e-14;
const DEFAULT_ACID_VOLUME_ML = 25.0;
const BASE_MOLARITY = 0.1;
const MAX_BURETTE_ML = 50.0;

export type TitrationIndicator = 'phenolphthalein' | 'bromothymol_blue' | 'methyl_orange';

/**
 * Exact strong acid (HCl) + strong base (NaOH) titration pH from charge balance:
 *   [H+] - Kw/[H+] = (Ca*Va - Cb*Vb) / (Va + Vb)
 */
export function computeStrongAcidBasePH(
  acidVolumeMl: number,
  acidMolarity: number,
  baseVolumeMl: number,
  baseMolarity: number
): number {
  const totalVolMl = Math.max(0.1, acidVolumeMl + baseVolumeMl);
  const delta = (acidMolarity * acidVolumeMl - baseMolarity * baseVolumeMl) / totalVolMl;

  let hPlus: number;
  if (Math.abs(delta) < 1e-12) {
    hPlus = Math.sqrt(KW);
  } else if (delta > 0) {
    hPlus = 0.5 * (delta + Math.sqrt(delta * delta + 4 * KW));
  } else {
    const absDelta = -delta;
    const ohMinus = 0.5 * (absDelta + Math.sqrt(absDelta * absDelta + 4 * KW));
    hPlus = KW / ohMinus;
  }

  return Math.max(0, Math.min(14, -Math.log10(hPlus)));
}

function interpolateHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const parse = (h: string) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const r = Math.round(r1 + (r2 - r1) * clamped)
    .toString(16)
    .padStart(2, '0');
  const g = Math.round(g1 + (g2 - g1) * clamped)
    .toString(16)
    .padStart(2, '0');
  const b = Math.round(b1 + (b2 - b1) * clamped)
    .toString(16)
    .padStart(2, '0');
  return `#${r}${g}${b}`;
}

export function resolveIndicatorColor(
  indicator: TitrationIndicator,
  pH: number
): { hex: string; label: string } {
  if (indicator === 'bromothymol_blue') {
    const alpha = 1 / (1 + Math.pow(10, 7.1 - pH));
    if (pH < 6.0) return { hex: '#eab308', label: 'Yellow (Acidic)' };
    if (pH <= 7.6) {
      return {
        hex: interpolateHex('#eab308', '#2563eb', alpha),
        label: 'Green Transition (Endpoint Zone)',
      };
    }
    return { hex: '#2563eb', label: 'Blue (Basic)' };
  }

  if (indicator === 'methyl_orange') {
    const alpha = 1 / (1 + Math.pow(10, 3.7 - pH));
    if (pH < 3.1) return { hex: '#dc2626', label: 'Red (Acidic)' };
    if (pH <= 4.4) {
      return {
        hex: interpolateHex('#dc2626', '#f59e0b', alpha),
        label: 'Orange Transition',
      };
    }
    return { hex: '#f59e0b', label: 'Yellow (Above pH 4.4)' };
  }

  // Default: phenolphthalein (pKa = 9.3, colorless -> magenta)
  const alpha = 1 / (1 + Math.pow(10, 9.3 - pH));
  if (pH < 8.2) return { hex: '#e0f2fe', label: 'Colorless (Acidic / Neutral)' };
  if (pH <= 10.0) {
    return {
      hex: interpolateHex('#e0f2fe', '#db2777', alpha),
      label: 'Pale Pink Endpoint',
    };
  }
  return { hex: '#db2777', label: 'Deep Magenta (Basic)' };
}

function resolveEquivalenceStatus(addedVolumeMl: number, eqVolumeMl: number): string {
  const diff = addedVolumeMl - eqVolumeMl;
  if (Math.abs(diff) <= 0.15) return 'At Equivalence Point';
  if (diff < 0) return `Pre-Equivalence (${Math.abs(diff).toFixed(1)} mL remaining)`;
  return `Excess NaOH (+${diff.toFixed(1)} mL past eq.)`;
}

function getIndicator(params: SimulationParams): TitrationIndicator {
  if (params.indicator === 'bromothymol_blue') return 'bromothymol_blue';
  if (params.indicator === 'methyl_orange') return 'methyl_orange';
  return 'phenolphthalein';
}

function evaluateTitration(
  params: SimulationParams,
  addedVolumeMl: number,
  dropActive: boolean
): {
  pH: number;
  indicatorInfo: { hex: string; label: string };
  equivalenceStatus: string;
  snapshot: TitrationVisualSnapshot;
} {
  const acidMolarity = Math.max(0.02, Number(params.acidMolarity ?? 0.1) || 0.1);
  const indicator = getIndicator(params);
  const stirrerOn = params.stirrerOn !== false;
  const pH = computeStrongAcidBasePH(
    DEFAULT_ACID_VOLUME_ML,
    acidMolarity,
    addedVolumeMl,
    BASE_MOLARITY
  );
  const eqVolumeMl = (acidMolarity * DEFAULT_ACID_VOLUME_ML) / BASE_MOLARITY;
  const indicatorInfo = resolveIndicatorColor(indicator, pH);
  const equivalenceStatus = resolveEquivalenceStatus(addedVolumeMl, eqVolumeMl);

  return {
    pH,
    indicatorInfo,
    equivalenceStatus,
    snapshot: {
      kind: 'titration',
      addedVolumeMl,
      acidVolumeMl: DEFAULT_ACID_VOLUME_ML,
      acidMolarity,
      baseMolarity: BASE_MOLARITY,
      pH,
      indicator,
      flaskColorHex: indicatorInfo.hex,
      dropActive,
      stirrerOn,
      equivalenceVolumeMl: eqVolumeMl,
    },
  };
}

export const titrationDefaultConfig: SimulationConfig = {
  visualType: 'titration',
  timeMode: 'step',
  defaultParameters: {
    acidMolarity: 0.1,
    indicator: 'phenolphthalein',
    stirrerOn: true,
  },
  controls: [
    {
      key: 'acidMolarity',
      label: 'HCl Sample Concentration (25 mL)',
      type: 'select',
      unit: 'M',
      defaultValue: 0.1,
      options: [
        { label: '0.08 M HCl', value: 0.08 },
        { label: '0.10 M HCl', value: 0.1 },
        { label: '0.12 M HCl', value: 0.12 },
      ],
    },
    {
      key: 'indicator',
      label: 'pH Indicator',
      type: 'select',
      defaultValue: 'phenolphthalein',
      options: [
        { label: 'Phenolphthalein (pH 8.2 - 10.0)', value: 'phenolphthalein' },
        { label: 'Bromothymol Blue (pH 6.0 - 7.6)', value: 'bromothymol_blue' },
        { label: 'Methyl Orange (pH 3.1 - 4.4)', value: 'methyl_orange' },
      ],
    },
    {
      key: 'stirrerOn',
      label: 'Magnetic Stirrer',
      type: 'toggle',
      defaultValue: true,
    },
    {
      key: 'dispense_01',
      label: 'Add +0.1 mL NaOH (Drop)',
      type: 'button',
      actionKey: 'dispense',
      actionPayload: { volumeMl: 0.1 },
    },
    {
      key: 'dispense_05',
      label: 'Add +0.5 mL NaOH',
      type: 'button',
      actionKey: 'dispense',
      actionPayload: { volumeMl: 0.5 },
    },
    {
      key: 'dispense_1',
      label: 'Add +1.0 mL NaOH',
      type: 'button',
      actionKey: 'dispense',
      actionPayload: { volumeMl: 1.0 },
    },
    {
      key: 'dispense_5',
      label: 'Add +5.0 mL NaOH',
      type: 'button',
      actionKey: 'dispense',
      actionPayload: { volumeMl: 5.0 },
    },
  ],
  outputs: [
    { key: 'addedVolumeMl', label: 'NaOH Added', unit: 'mL', precision: 2 },
    { key: 'pH', label: 'Solution pH', unit: '', precision: 2 },
    { key: 'indicatorLabel', label: 'Indicator State' },
    { key: 'equivalenceStatus', label: 'Titration Phase' },
  ],
  chart: {
    title: 'Acid-Base Titration Curve (pH vs NaOH Added)',
    xKey: 'addedVolumeMl',
    xLabel: 'Volume 0.1M NaOH Added (mL)',
    yKey: 'pH',
    yLabel: 'pH',
  },
};

function dispenseVolume(state: SimulationState, deltaMl: number): SimulationState {
  const currentVol = Number(state.internal.addedVolumeMl ?? 0);
  const nextVol = Math.min(MAX_BURETTE_ML, Math.max(0, Number((currentVol + deltaMl).toFixed(2))));
  const evaluated = evaluateTitration(state.params, nextVol, true);

  return {
    ...state,
    stepCount: state.stepCount + 1,
    outputs: {
      addedVolumeMl: Number(nextVol.toFixed(2)),
      pH: Number(evaluated.pH.toFixed(2)),
      indicatorLabel: evaluated.indicatorInfo.label,
      equivalenceStatus: evaluated.equivalenceStatus,
    },
    history: [
      ...state.history.slice(-199),
      {
        addedVolumeMl: Number(nextVol.toFixed(2)),
        pH: Number(evaluated.pH.toFixed(2)),
      },
    ],
    internal: {
      ...state.internal,
      addedVolumeMl: nextVol,
    },
    visualSnapshot: evaluated.snapshot,
  };
}

export const titrationEngine: SimulationModule = {
  key: 'acid-base-titration',
  subject: 'chemistry',
  title: 'Acid-Base Titration Lab',
  defaultConfig: titrationDefaultConfig,

  createInitialState(initialParams?: SimulationParams, config?: SimulationConfig): SimulationState {
    const activeConfig = config ?? titrationDefaultConfig;
    const params = sanitizeParamsForConfig(activeConfig, {
      ...titrationDefaultConfig.defaultParameters,
      ...(config?.defaultParameters ?? {}),
      ...(initialParams ?? {}),
    });
    const evaluated = evaluateTitration(params, 0, false);

    return {
      params,
      timeS: 0,
      stepCount: 0,
      outputs: {
        addedVolumeMl: 0,
        pH: Number(evaluated.pH.toFixed(2)),
        indicatorLabel: evaluated.indicatorInfo.label,
        equivalenceStatus: evaluated.equivalenceStatus,
      },
      history: [{ addedVolumeMl: 0, pH: Number(evaluated.pH.toFixed(2)) }],
      internal: {
        addedVolumeMl: 0,
      },
      visualSnapshot: evaluated.snapshot,
    };
  },

  step(state: SimulationState, dtSeconds: number): SimulationState {
    const dripMl = Math.max(0.05, Number((0.5 * dtSeconds).toFixed(2)));
    return dispenseVolume({ ...state, timeS: state.timeS + dtSeconds }, dripMl);
  },

  applyParamChange(
    state: SimulationState,
    key: string,
    value: SimulationParamValue
  ): SimulationState {
    const sanitized = sanitizeControlParam(titrationDefaultConfig, key, value);
    const nextParams: SimulationParams = { ...state.params, [key]: sanitized };
    // Changing sample molarity prepares a fresh flask
    if (key === 'acidMolarity') {
      return titrationEngine.createInitialState(nextParams);
    }

    const currentVol = Number(state.internal.addedVolumeMl ?? 0);
    const evaluated = evaluateTitration(nextParams, currentVol, false);

    return {
      ...state,
      params: nextParams,
      outputs: {
        ...state.outputs,
        pH: Number(evaluated.pH.toFixed(2)),
        indicatorLabel: evaluated.indicatorInfo.label,
        equivalenceStatus: evaluated.equivalenceStatus,
      },
      visualSnapshot: evaluated.snapshot,
    };
  },

  dispatchAction(
    state: SimulationState,
    actionKey: string,
    payload?: Record<string, unknown>
  ): SimulationState {
    if (actionKey === 'dispense') {
      const volumeMl = Number(payload?.volumeMl ?? 0.5);
      if (Number.isFinite(volumeMl) && volumeMl > 0) {
        return dispenseVolume(state, volumeMl);
      }
    }
    return state;
  },
};
