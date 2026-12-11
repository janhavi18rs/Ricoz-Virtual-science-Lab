import { describe, expect, it } from 'vitest';
import {
  computeCatalaseRates,
  enzymeKineticsEngine,
} from '../simulations/biology/enzymeKineticsEngine';
import {
  computeStrongAcidBasePH,
  resolveIndicatorColor,
  titrationEngine,
} from '../simulations/chemistry/titrationEngine';
import {
  listRegisteredSimulationKeys,
  resolveSimulationModuleAndConfig,
} from '../simulations/core/registry';
import { ohmsLawEngine, solveDcCircuit } from '../simulations/physics/ohmsLawEngine';
import {
  computeTheoreticalPeriodS,
  pendulumEngine,
} from '../simulations/physics/pendulumEngine';

describe('Pure Scientific Simulation Engines (Framework-Agnostic)', () => {
  describe('Physics: Simple Pendulum Engine (RK4)', () => {
    it('matches harmonic + elliptic period and conserves mechanical energy when undamped', () => {
      const state0 = pendulumEngine.createInitialState({
        lengthM: 1.0,
        massKg: 1.5,
        gravity: 9.81,
        initialAngleDeg: 10,
        airDamping: false,
      });

      const initialEnergy = Number(state0.outputs.totalEnergyJ);
      const expectedPeriod = computeTheoreticalPeriodS(1.0, 9.81, 10);
      expect(expectedPeriod).toBeCloseTo(2.008, 2);

      let s = state0;
      for (let i = 0; i < 300; i += 1) {
        s = pendulumEngine.step(s, 0.02);
      }

      expect(Number(s.outputs.oscillations)).toBeGreaterThanOrEqual(2);
      expect(Number(s.outputs.measuredPeriodS)).toBeCloseTo(expectedPeriod, 1);
      expect(Number(s.outputs.totalEnergyJ)).toBeCloseTo(initialEnergy, 2);
    });

    it('dissipates mechanical energy when air damping is enabled', () => {
      const undamped = pendulumEngine.createInitialState({ airDamping: true, initialAngleDeg: 35 });
      const e0 = Number(undamped.outputs.totalEnergyJ);

      let s = undamped;
      for (let i = 0; i < 200; i += 1) {
        s = pendulumEngine.step(s, 0.02);
      }

      expect(Number(s.outputs.totalEnergyJ)).toBeLessThan(e0 * 0.9);
    });
  });

  describe("Physics: Ohm's Law & DC Circuit Engine", () => {
    it('solves series and parallel circuits accurately and cuts current when switch opens', () => {
      const series = solveDcCircuit('series', 12, 10, 20, true);
      expect(series.equivalentResistanceOhm).toBe(30);
      expect(series.totalCurrentA).toBeCloseTo(0.4, 5);
      expect(series.v1DropV + series.v2DropV).toBeCloseTo(12, 5);
      expect(series.powerW).toBeCloseTo(4.8, 5);

      const parallel = solveDcCircuit('parallel', 12, 10, 20, true);
      expect(parallel.equivalentResistanceOhm).toBeCloseTo(200 / 30, 5);
      expect(parallel.i1A).toBeCloseTo(1.2, 5);
      expect(parallel.i2A).toBeCloseTo(0.6, 5);
      expect(parallel.totalCurrentA).toBeCloseTo(1.8, 5);

      let state = ohmsLawEngine.createInitialState({
        circuitMode: 'series',
        voltageV: 12,
        r1Ohm: 10,
        r2Ohm: 20,
        switchClosed: true,
      });
      expect(Number(state.outputs.totalCurrentA)).toBeCloseTo(0.4, 3);

      state = ohmsLawEngine.applyParamChange(state, 'switchClosed', false);
      expect(Number(state.outputs.totalCurrentA)).toBe(0);
      expect(Number(state.outputs.powerW)).toBe(0);
    });
  });

  describe('Chemistry: Acid-Base Titration Engine', () => {
    it('computes exact strong-acid/strong-base titration pH and equivalence point', () => {
      expect(computeStrongAcidBasePH(25, 0.1, 0, 0.1)).toBeCloseTo(1.0, 4);
      expect(computeStrongAcidBasePH(25, 0.1, 25, 0.1)).toBeCloseTo(7.0, 4);
      expect(computeStrongAcidBasePH(25, 0.1, 26, 0.1)).toBeGreaterThan(11.0);

      expect(resolveIndicatorColor('phenolphthalein', 7.0).hex).toBe('#e0f2fe');
      expect(resolveIndicatorColor('phenolphthalein', 10.5).hex).toBe('#db2777');

      let state = titrationEngine.createInitialState({
        acidMolarity: 0.1,
        indicator: 'phenolphthalein',
      });
      expect(Number(state.outputs.pH)).toBeCloseTo(1.0, 2);

      for (let i = 0; i < 5; i += 1) {
        state = titrationEngine.dispatchAction!(state, 'dispense', { volumeMl: 5.0 });
      }
      expect(Number(state.outputs.addedVolumeMl)).toBe(25);
      expect(Number(state.outputs.pH)).toBeCloseTo(7.0, 2);
      expect(String(state.outputs.equivalenceStatus)).toContain('Equivalence');
    });
  });

  describe('Biology: Catalase Enzyme Kinetics Engine', () => {
    it('exhibits Q10 peak, thermal denaturation, pH bell curve, and Michaelis-Menten kinetics', () => {
      const optimal = computeCatalaseRates(37, 7.0, 30, false);
      const lowPh = computeCatalaseRates(37, 2.5, 30, false);
      const extremeHeat = computeCatalaseRates(75, 7.0, 30, false);
      const heatShocked = computeCatalaseRates(37, 7.0, 30, true);

      expect(optimal.nativeFraction).toBeGreaterThan(0.95);
      expect(optimal.oxygenRateMlPerMin).toBeGreaterThan(lowPh.oxygenRateMlPerMin * 5);
      expect(extremeHeat.nativeFraction).toBeLessThan(0.01);
      expect(extremeHeat.oxygenRateMlPerMin).toBeLessThan(optimal.oxygenRateMlPerMin * 0.05);
      expect(heatShocked.oxygenRateMlPerMin).toBe(0);

      // Michaelis-Menten half-maximal substrate behavior at Km = 15 mM
      const atKm = computeCatalaseRates(25, 7.0, 15, false);
      const veryHigh = computeCatalaseRates(25, 7.0, 15000, false);
      expect(atKm.oxygenRateMlPerMin / veryHigh.oxygenRateMlPerMin).toBeCloseTo(0.5, 2);

      let state = enzymeKineticsEngine.createInitialState({
        temperatureC: 37,
        pH: 7.0,
        substrateMm: 30,
        heatShocked: false,
      });
      state = enzymeKineticsEngine.step(state, 0.5);
      expect(Number(state.outputs.totalOxygenMl)).toBeGreaterThan(0);
    });
  });

  describe('Simulation Registry & Config Merging', () => {
    it('registers all core labs and merges DB simulationConfig overrides', () => {
      expect(listRegisteredSimulationKeys()).toEqual(
        expect.arrayContaining([
          'pendulum-gravity',
          'ohms-law-circuit',
          'acid-base-titration',
          'enzyme-kinetics',
        ])
      );

      const resolved = resolveSimulationModuleAndConfig({
        simulationKey: 'pendulum-gravity',
        simulationConfig: {
          defaultParameters: { lengthM: 2.0 },
        },
      });
      expect(resolved.isFallback).toBe(false);
      expect(resolved.config.defaultParameters.lengthM).toBe(2.0);

      const fallback = resolveSimulationModuleAndConfig({
        simulationKey: 'unknown-new-lab',
        title: 'Refraction Prototype',
      });
      expect(fallback.isFallback).toBe(true);
      expect(fallback.config.visualType).toBe('generic');
    });
  });
});
