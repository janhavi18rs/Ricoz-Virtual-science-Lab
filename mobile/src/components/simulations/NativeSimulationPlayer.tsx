import Slider from '@react-native-community/slider';
import {
  ChevronDown,
  ClipboardCheck,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  StepForward,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { resolveSimulationModuleAndConfig } from '../../simulations/core/registry';
import {
  SimulationConfig,
  SimulationControlConfig,
  SimulationParamValue,
  SimulationState,
} from '../../simulations/core/types';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';
import { ExperimentRecord } from '../../types/api';
import { Button } from '../ui/Button';
import { OptionPickerModal } from '../ui/OptionPickerModal';
import { NativeSimulationVisuals } from './NativeSimulationVisuals';

export interface CapturedMeasurement {
  inputs: Record<string, string | number>;
  outputs: Record<string, string | number>;
  summaryNote: string;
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

export function NativeSimulationPlayer({
  experiment,
  onCaptureMeasurement,
  resetSignal = 0,
  disabled = false,
}: {
  experiment: Pick<ExperimentRecord, '_id' | 'title' | 'simulationKey'> & {
    simulationConfig?: Partial<SimulationConfig> | null;
  };
  onCaptureMeasurement: (measurement: CapturedMeasurement) => void;
  resetSignal?: number;
  disabled?: boolean;
}) {
  const { simulationModule, config } = useMemo(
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
  const [activeSelectCtrl, setActiveSelectCtrl] = useState<SimulationControlConfig | null>(null);

  const simModuleRef = useRef(simulationModule);
  simModuleRef.current = simulationModule;

  useEffect(() => {
    setIsRunning(false);
    setSimState(simulationModule.createInitialState(config.defaultParameters, config));
  }, [simulationModule, config, experiment._id, resetSignal]);

  // Auto-pause active simulation when mobile app backgrounds
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        setIsRunning(false);
      }
    });
    return () => sub.remove();
  }, []);

  // Throttled RAF loop (~25 FPS UI commit rate for mobile responsiveness & battery efficiency)
  useEffect(() => {
    if (!isRunning || disabled) return;
    let frameId = 0;
    let lastTs = performance.now();
    let accumDt = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      accumDt += elapsed;
      if (accumDt >= 0.04) {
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

  const handleStep = useCallback(() => {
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
    <View style={styles.container}>
      {/* Transport Controls */}
      <View style={styles.transportCard}>
        <View style={styles.transportRow}>
          <Button
            title={isRunning ? 'Pause' : config.timeMode === 'step' ? 'Auto' : 'Start'}
            size="sm"
            variant={isRunning ? 'secondary' : 'primary'}
            disabled={disabled}
            onPress={() => setIsRunning((r) => !r)}
            icon={
              isRunning ? (
                <Pause size={14} color={COLORS.primaryDark} />
              ) : (
                <Play size={14} color="#ffffff" />
              )
            }
          />
          <Button
            title="Step"
            size="sm"
            variant="outline"
            disabled={disabled}
            onPress={handleStep}
            icon={<StepForward size={14} color={COLORS.text} />}
          />
          <Button
            title="Reset"
            size="sm"
            variant="outline"
            disabled={disabled}
            onPress={handleReset}
            icon={<RotateCcw size={14} color={COLORS.text} />}
          />
          <Button
            title="Restart"
            size="sm"
            variant="outline"
            disabled={disabled}
            onPress={handleRestart}
            icon={<RefreshCw size={14} color={COLORS.text} />}
          />
        </View>

        <View style={styles.captureRow}>
          <View style={styles.timerPill}>
            <Text style={styles.timerText}>{`t = ${simState.timeS.toFixed(1)}s`}</Text>
          </View>
          <Button
            title="Record Observation"
            size="sm"
            disabled={disabled}
            onPress={handleRecordObservation}
            icon={<ClipboardCheck size={14} color="#ffffff" />}
            style={styles.recordBtn}
          />
        </View>
      </View>

      {/* Apparatus + Live Chart */}
      <NativeSimulationVisuals
        snapshot={simState.visualSnapshot}
        history={simState.history}
        chart={config.chart}
      />

      {/* Real-time Outputs Grid */}
      <View style={styles.outputsGrid}>
        {config.outputs.map((out) => (
          <View key={out.key} style={styles.outputTile}>
            <Text style={styles.outputLabel}>{out.label}</Text>
            <Text style={styles.outputValue}>
              {formatOutputValue(simState.outputs[out.key], out.precision, out.unit)}
            </Text>
          </View>
        ))}
      </View>

      {/* Lab Action Buttons (e.g., dispense base) */}
      {actionButtons.length > 0 ? (
        <View style={styles.actionsCard}>
          <Text style={styles.sectionLabel}>LAB ACTIONS</Text>
          <View style={styles.actionsWrap}>
            {actionButtons.map((btn) => (
              <Button
                key={btn.key}
                title={btn.label}
                size="sm"
                variant="secondary"
                disabled={disabled}
                onPress={() => handleButtonAction(btn)}
              />
            ))}
          </View>
        </View>
      ) : null}

      {/* Parameter Controls */}
      {regularControls.length > 0 ? (
        <View style={styles.controlsCard}>
          <Text style={styles.sectionLabel}>APPARATUS PARAMETERS</Text>
          {regularControls.map((ctrl) => {
            const val = simState.params[ctrl.key] ?? ctrl.defaultValue;

            if (ctrl.type === 'slider') {
              const numVal = Number(val ?? ctrl.min ?? 0);
              return (
                <View key={ctrl.key} style={styles.controlItem}>
                  <View style={styles.controlLabelRow}>
                    <Text style={styles.controlLabel}>{ctrl.label}</Text>
                    <Text style={styles.controlValue}>
                      {numVal}
                      {ctrl.unit ? ` ${ctrl.unit}` : ''}
                    </Text>
                  </View>
                  <Slider
                    minimumValue={ctrl.min ?? 0}
                    maximumValue={ctrl.max ?? 100}
                    step={ctrl.step ?? 1}
                    value={numVal}
                    disabled={disabled}
                    minimumTrackTintColor={COLORS.primary}
                    maximumTrackTintColor={COLORS.borderStrong}
                    thumbTintColor={COLORS.primaryDark}
                    onValueChange={(nextVal) => handleParamChange(ctrl.key, Number(nextVal.toFixed(3)))}
                  />
                </View>
              );
            }

            if (ctrl.type === 'select') {
              const matched = ctrl.options?.find((opt) => String(opt.value) === String(val));
              return (
                <View key={ctrl.key} style={styles.controlItem}>
                  <Text style={styles.controlLabel}>{ctrl.label}</Text>
                  <Pressable
                    disabled={disabled}
                    onPress={() => setActiveSelectCtrl(ctrl)}
                    style={styles.selectButton}
                  >
                    <Text style={styles.selectText}>
                      {matched?.label ?? String(val ?? 'Choose option')}
                    </Text>
                    <ChevronDown size={16} color={COLORS.textMuted} />
                  </Pressable>
                </View>
              );
            }

            if (ctrl.type === 'toggle') {
              const checked = Boolean(val);
              return (
                <View key={ctrl.key} style={styles.toggleRow}>
                  <Text style={styles.controlLabel}>{ctrl.label}</Text>
                  <Switch
                    value={checked}
                    disabled={disabled}
                    trackColor={{ false: COLORS.borderStrong, true: COLORS.primary }}
                    thumbColor="#ffffff"
                    onValueChange={(nextVal) => handleParamChange(ctrl.key, nextVal)}
                  />
                </View>
              );
            }

            return null;
          })}
        </View>
      ) : null}

      <OptionPickerModal
        visible={Boolean(activeSelectCtrl)}
        title={activeSelectCtrl?.label ?? 'Select Option'}
        options={activeSelectCtrl?.options ?? []}
        selectedValue={
          activeSelectCtrl
            ? (simState.params[activeSelectCtrl.key] as string | number | undefined)
            : undefined
        }
        onSelect={(nextVal) => {
          if (activeSelectCtrl) {
            handleParamChange(activeSelectCtrl.key, nextVal);
          }
        }}
        onClose={() => setActiveSelectCtrl(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },
  transportCard: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  transportRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  captureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  timerPill: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  timerText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  recordBtn: {
    flex: 1,
  },
  outputsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  outputTile: {
    width: '48%',
    flexGrow: 1,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    padding: SPACING.md,
  },
  outputLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.textMuted,
  },
  outputValue: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  actionsCard: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  actionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  controlsCard: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    gap: SPACING.md,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.5,
  },
  controlItem: {
    gap: 4,
  },
  controlLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  controlLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    flex: 1,
  },
  controlValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
  },
  selectText: {
    fontSize: 13,
    color: COLORS.text,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.bg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
});
