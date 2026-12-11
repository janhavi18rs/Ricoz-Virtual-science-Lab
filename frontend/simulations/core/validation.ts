import { SimulationConfig, SimulationParamValue, SimulationParams } from './types';

export function clampFiniteNumber(
  raw: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function sanitizeControlParam(
  config: SimulationConfig,
  key: string,
  value: SimulationParamValue
): SimulationParamValue {
  const control = config.controls.find((c) => c.key === key);
  if (!control) return value;

  if (control.type === 'toggle') {
    return Boolean(value);
  }

  if (control.type === 'slider') {
    const min = typeof control.min === 'number' ? control.min : -Infinity;
    const max = typeof control.max === 'number' ? control.max : Infinity;
    const fallback =
      typeof control.defaultValue === 'number'
        ? control.defaultValue
        : typeof config.defaultParameters[key] === 'number'
          ? Number(config.defaultParameters[key])
          : 0;
    return clampFiniteNumber(value, min, max, fallback);
  }

  if (control.type === 'select' && control.options && control.options.length > 0) {
    const match = control.options.find((opt) => String(opt.value) === String(value));
    return match ? match.value : control.options[0].value;
  }

  return value;
}

export function sanitizeParamsForConfig(
  config: SimulationConfig,
  params: SimulationParams
): SimulationParams {
  const clean: SimulationParams = { ...config.defaultParameters };
  for (const [key, val] of Object.entries(params)) {
    clean[key] = sanitizeControlParam(config, key, val);
  }
  return clean;
}
