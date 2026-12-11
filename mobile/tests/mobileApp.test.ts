import { describe, expect, it } from 'vitest';
import { enzymeKineticsEngine } from '../src/simulations/biology/enzymeKineticsEngine';
import {
  computeStrongAcidBasePH,
  titrationEngine,
} from '../src/simulations/chemistry/titrationEngine';
import { resolveSimulationModuleAndConfig } from '../src/simulations/core/registry';
import { ohmsLawEngine, solveDcCircuit } from '../src/simulations/physics/ohmsLawEngine';
import {
  computeTheoreticalPeriodS,
  pendulumEngine,
} from '../src/simulations/physics/pendulumEngine';
import {
  ROLE_LABELS,
  formatShortDate,
  isStudentRole,
  resolveAuthRedirect,
  validateAcceptInviteInputs,
  validateLoginInputs,
} from '../src/utils/roleRoutes';

describe('Mobile Shared Business Logic & Scientific Engines', () => {
  it('evaluates student role checks, auth navigation redirects, and form validation cleanly', () => {
    expect(isStudentRole('student')).toBe(true);
    expect(isStudentRole('teacher')).toBe(false);
    expect(isStudentRole(null)).toBe(false);
    expect(ROLE_LABELS.student).toBe('Student');
    expect(formatShortDate(null)).toBe('—');
    expect(formatShortDate('invalid')).toBe('—');

    // Unauthenticated users stay on (auth) or redirect to login
    expect(resolveAuthRedirect(null, '(tabs)')).toBe('/(auth)/login');
    expect(resolveAuthRedirect(null, 'experiments')).toBe('/(auth)/login');
    expect(resolveAuthRedirect(null, '(auth)')).toBeNull();

    // Non-student roles are routed to unauthorized
    expect(resolveAuthRedirect({ role: 'teacher' }, '(auth)')).toBe('/unauthorized');
    expect(resolveAuthRedirect({ role: 'school_admin' }, '(tabs)')).toBe('/unauthorized');
    expect(resolveAuthRedirect({ role: 'platform_admin' }, 'unauthorized')).toBeNull();

    // Student users enter tabs from auth/unauthorized/root, otherwise stay put
    expect(resolveAuthRedirect({ role: 'student' }, '(auth)')).toBe('/(tabs)');
    expect(resolveAuthRedirect({ role: 'student' }, 'unauthorized')).toBe('/(tabs)');
    expect(resolveAuthRedirect({ role: 'student' }, undefined)).toBe('/(tabs)');
    expect(resolveAuthRedirect({ role: 'student' }, '(tabs)')).toBeNull();
    expect(resolveAuthRedirect({ role: 'student' }, 'experiments')).toBeNull();

    // Auth form validation
    expect(validateLoginInputs('', 'secret')).toBeTruthy();
    expect(validateLoginInputs('bad-email', 'secret')).toBe('Please provide a valid email address.');
    expect(validateLoginInputs('student@school.edu', 'Password123!')).toBeNull();

    expect(validateAcceptInviteInputs('short', 'Password123!')).toBeTruthy();
    expect(validateAcceptInviteInputs('valid-invite-token-1234', 'weak')).toBeTruthy();
    expect(validateAcceptInviteInputs('valid-invite-token-1234', 'StrongPass1')).toBeNull();
  });

  it('runs all 4 scientific simulation engines with boundary clamping', () => {
    expect(computeTheoreticalPeriodS(1.0, 9.81, 10)).toBeCloseTo(2.008, 2);
    const p = pendulumEngine.createInitialState({ lengthM: -2 });
    expect(p.params.lengthM).toBe(0.3);

    const s = solveDcCircuit('parallel', 12, 10, 20, true);
    expect(s.totalCurrentA).toBeCloseTo(1.8, 5);
    const circuit = ohmsLawEngine.createInitialState({ voltageV: 100 });
    expect(circuit.params.voltageV).toBe(24);

    expect(computeStrongAcidBasePH(25, 0.1, 25, 0.1)).toBeCloseTo(7.0, 4);
    const titr = titrationEngine.dispatchAction!(
      titrationEngine.createInitialState(),
      'dispense',
      { volumeMl: 25 }
    );
    expect(Number(titr.outputs.pH)).toBeCloseTo(7.0, 2);

    const enz = enzymeKineticsEngine.createInitialState({ temperatureC: 200 });
    expect(enz.params.temperatureC).toBe(80);

    const resolved = resolveSimulationModuleAndConfig({ simulationKey: 'pendulum-gravity' });
    expect(resolved.isFallback).toBe(false);
  });
});
