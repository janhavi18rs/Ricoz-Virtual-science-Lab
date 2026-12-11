'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, RefreshCw, StepForward, ClipboardCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { resolveSimulationModuleAndConfig } from '@/simulations/core/registry';
import {
  SimulationConfig,
  SimulationControlConfig,
  SimulationParamValue,
  SimulationState,
} from '@/simulations/core/types';
import { ExperimentRecord } from '@/types/api';
import { SimulationVisualRenderer } from './SimulationVisualRenderer';

export interface CapturedMeasurement {
  inputs: Record<string, string | number>;
  outputs: Record<string, string | number>;
  summaryNote: string;
}

export interface ReusableSimulationPlayerProps {
  experiment: Pick<ExperimentRecord, '_id' | 'title' | 'simulationKey'> & {
    simulationConfig?: Partial<SimulationConfig> | null;
  };
  onCaptureMeasurement: (measurement: CapturedMeasurement) => void;
  resetSignal?: number;
  disabled?: boolean;
}

function serializeInputs(
  params: Record<string, SimulationParamValue>
): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    out[k] = typeof v === 'boolean' ? (v ? 'On' : 'Off') : v;
  }
  return out;
}

function formatOutputValue(
  raw: string | number | undefined,
  precision?: number,
  unit?: string
): string {
  if (raw === undefined || raw === null) return '--';
  const base =
    typeof raw === 'number' && typeof precision === 'number'
      ? raw.toFixed(precision)
      : String(raw);
  return unit ? `${base} ${unit}` : base;
}

export function ReusableSimulationPlayer({
  experiment,
  onCaptureMeasurement,
  resetSignal = 0,
  disabled = false,
}: ReusableSimulationPlayerProps) {
  const { simulationModule, config, isFallback } = useMemo(
    () =>
      resolveSimulationModuleAndConfig({
        simulationKey: experiment.simulationKey,
        title: experiment.title,
        simulationConfig: experiment.simulationConfig,
      }),
    [experiment.simulationKey, experiment.title, experiment.simulationConfig]
  );

  const [simState, setSimState] = useState<SimulationState>(() =>
    simulationModule.createInitialState(config.defaultParameters, config)
  );
  const [isRunning, setIsRunning] = useState(false);

  const simModuleRef = useRef(simulationModule);
  simModuleRef.current = simulationModule;

  // Re-initialize when experiment changes or external resetSignal bumps
  useEffect(() => {
    setIsRunning(false);
    setSimState(simulationModule.createInitialState(config.defaultParameters, config));
  }, [simulationModule, config, experiment._id, resetSignal]);

  // Continuous simulation timer (RAF throttled to ~25 FPS React commits for low-end devices)
  useEffect(() => {
    if (!isRunning || disabled) return;
    let frameId = 0;
    let lastTs = performance.now();
    let accumDt = 0;
    const MIN_FRAME_INTERVAL_S = 0.04;

    const tick = (now: number) => {
      const elapsed = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      accumDt += elapsed;

      if (accumDt >= MIN_FRAME_INTERVAL_S) {
        const stepDt = Math.min(0.05, accumDt);
        accumDt = 0;
        setSimState((prev) => simModuleRef.current.step(prev, stepDt));
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isRunning, disabled]);

  const handleParamChange = useCallback(
    (key: string, value: SimulationParamValue) => {
      if (disabled) return;
      setSimState((prev) => simulationModule.applyParamChange(prev, key, value));
    },
    [disabled, simulationModule]
  );

  const handleButtonAction = useCallback(
    (ctrl: SimulationControlConfig) => {
      if (disabled || !ctrl.actionKey || !simulationModule.dispatchAction) return;
      setSimState((prev) =>
        simulationModule.dispatchAction!(prev, ctrl.actionKey!, ctrl.actionPayload)
      );
    },
    [disabled, simulationModule]
  );

  const handleStepOnce = useCallback(() => {
    if (disabled) return;
    setIsRunning(false);
    setSimState((prev) => simulationModule.step(prev, 0.25));
  }, [disabled, simulationModule]);

  const handleReset = useCallback(() => {
    setIsRunning(false);
    setSimState((prev) => simulationModule.createInitialState(prev.params, config));
  }, [simulationModule, config]);

  const handleRestart = useCallback(() => {
    setIsRunning(false);
    setSimState(simulationModule.createInitialState(config.defaultParameters, config));
  }, [simulationModule, config]);

  const handleRecordObservation = useCallback(() => {
    const inputs = serializeInputs(simState.params);
    const summaryPairs = config.outputs
      .slice(0, 3)
      .map((o) => `${o.label}: ${formatOutputValue(simState.outputs[o.key], o.precision, o.unit)}`)
      .join(' | ');

    onCaptureMeasurement({
      inputs,
      outputs: { ...simState.outputs },
      summaryNote: `${experiment.title} @ t=${simState.timeS.toFixed(1)}s — ${summaryPairs}`,
    });
  }, [simState, config.outputs, experiment.title, onCaptureMeasurement]);

  const regularControls = config.controls.filter((c) => c.type !== 'button');
  const actionButtons = config.controls.filter((c) => c.type === 'button');

  return (
    <div className="space-y-5">
      {/* Top Transport Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={isRunning ? 'secondary' : 'primary'}
            onClick={() => setIsRunning((r) => !r)}
            disabled={disabled}
            className="gap-1.5"
          >
            {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isRunning
              ? 'Pause'
              : config.timeMode === 'step'
                ? 'Auto-Run'
                : 'Start'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleStepOnce}
            disabled={disabled}
            className="gap-1.5"
          >
            <StepForward className="h-4 w-4" />
            Step
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleReset}
            disabled={disabled}
            className="gap-1.5"
            title="Reset run time & chart while keeping current parameters"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleRestart}
            disabled={disabled}
            className="gap-1.5"
            title="Restore default apparatus settings and restart experiment"
          >
            <RefreshCw className="h-4 w-4" />
            Restart
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-md bg-white px-2.5 py-1 text-xs font-mono text-slate-700 border border-slate-200">
            t = {simState.timeS.toFixed(1)}s
          </span>
          <Button
            type="button"
            size="sm"
            onClick={handleRecordObservation}
            disabled={disabled}
            className="gap-1.5"
          >
            <ClipboardCheck className="h-4 w-4" />
            Record Observation
          </Button>
        </div>
      </div>

      {isFallback && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Using adaptive generic simulation runner for configuration key{' '}
          <code className="font-mono">{experiment.simulationKey}</code>.
        </div>
      )}

      {/* Visual Apparatus + Live Plot */}
      <SimulationVisualRenderer
        snapshot={simState.visualSnapshot}
        history={simState.history}
        chart={config.chart}
      />

      {/* Real-time Output Readouts */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {config.outputs.map((out) => (
          <div
            key={out.key}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
          >
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              {out.label}
            </p>
            <p className="mt-0.5 text-base font-bold font-mono text-slate-900">
              {formatOutputValue(simState.outputs[out.key], out.precision, out.unit)}
            </p>
          </div>
        ))}
      </div>

      {/* Action Buttons (e.g., Titration burette dispenses) */}
      {actionButtons.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-3">
          <span className="mr-2 text-xs font-semibold text-slate-600">Lab Actions:</span>
          {actionButtons.map((btn) => (
            <Button
              key={btn.key}
              type="button"
              size="sm"
              variant="secondary"
              disabled={disabled}
              onClick={() => handleButtonAction(btn)}
            >
              {btn.label}
            </Button>
          ))}
        </div>
      )}

      {/* Parameter Controls (Sliders, Selectors, Toggles) */}
      {regularControls.length > 0 && (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
          {regularControls.map((ctrl) => {
            const val = simState.params[ctrl.key] ?? ctrl.defaultValue;

            if (ctrl.type === 'slider') {
              const numVal = Number(val ?? ctrl.min ?? 0);
              return (
                <div key={ctrl.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                    <label htmlFor={`sim-ctrl-${ctrl.key}`}>{ctrl.label}</label>
                    <span className="font-mono text-sky-700">
                      {numVal}
                      {ctrl.unit ? ` ${ctrl.unit}` : ''}
                    </span>
                  </div>
                  <input
                    id={`sim-ctrl-${ctrl.key}`}
                    type="range"
                    min={ctrl.min ?? 0}
                    max={ctrl.max ?? 100}
                    step={ctrl.step ?? 1}
                    value={numVal}
                    disabled={disabled}
                    onChange={(e) => handleParamChange(ctrl.key, Number(e.target.value))}
                    className="h-2 w-full cursor-pointer accent-sky-600"
                  />
                </div>
              );
            }

            if (ctrl.type === 'select') {
              return (
                <div key={ctrl.key} className="space-y-1.5">
                  <label
                    htmlFor={`sim-ctrl-${ctrl.key}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    {ctrl.label}
                  </label>
                  <select
                    id={`sim-ctrl-${ctrl.key}`}
                    value={String(val ?? '')}
                    disabled={disabled}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const match = ctrl.options?.find((opt) => String(opt.value) === raw);
                      handleParamChange(ctrl.key, match ? match.value : raw);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
                  >
                    {(ctrl.options ?? []).map((opt) => (
                      <option key={String(opt.value)} value={String(opt.value)}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              );
            }

            if (ctrl.type === 'toggle') {
              const checked = Boolean(val);
              return (
                <div
                  key={ctrl.key}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                >
                  <span className="text-xs font-medium text-slate-700">{ctrl.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    disabled={disabled}
                    onClick={() => handleParamChange(ctrl.key, !checked)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      checked
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    {checked ? 'ON' : 'OFF'}
                  </button>
                </div>
              );
            }

            return null;
          })}
        </div>
      )}
    </div>
  );
}
