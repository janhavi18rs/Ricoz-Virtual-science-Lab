'use client';

import React from 'react';
import {
  CapturedMeasurement,
  ReusableSimulationPlayer,
} from '@/components/simulations/ReusableSimulationPlayer';
import { SimulationConfig } from '@/simulations/core/types';
import { ExperimentRecord } from '@/types/api';

export type { CapturedMeasurement };

export interface SimulationComponentProps {
  onCaptureMeasurement: (measurement: CapturedMeasurement) => void;
  resetSignal: number;
  disabled?: boolean;
}

export function SimulationPlayer({
  experiment,
  onCaptureMeasurement,
  resetSignal,
  disabled,
}: {
  experiment: Pick<ExperimentRecord, '_id' | 'title' | 'simulationKey'> & {
    simulationConfig?: Partial<SimulationConfig> | null;
  };
  onCaptureMeasurement: (measurement: CapturedMeasurement) => void;
  resetSignal: number;
  disabled?: boolean;
}) {
  return (
    <ReusableSimulationPlayer
      experiment={experiment}
      onCaptureMeasurement={onCaptureMeasurement}
      resetSignal={resetSignal}
      disabled={disabled}
    />
  );
}
