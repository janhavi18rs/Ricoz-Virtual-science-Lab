import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  CompletionTrendChart,
  ReportFilterBar,
  ScoreTrendChart,
  SubjectPerformanceBars,
} from '../components/reports/ReportVisuals';
import { ReusableSimulationPlayer } from '../components/simulations/ReusableSimulationPlayer';
import { Button } from '../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateNotice';
import { StatusBadge } from '../components/ui/StatusBadge';
import { enzymeKineticsEngine } from '../simulations/biology/enzymeKineticsEngine';
import { apiRequest, subscribeSessionExpired } from '../services/apiClient';
import { titrationEngine } from '../simulations/chemistry/titrationEngine';
import { ohmsLawEngine } from '../simulations/physics/ohmsLawEngine';
import { pendulumEngine } from '../simulations/physics/pendulumEngine';
import {
  ROLE_HOME_ROUTES,
  getHomeRouteForRole,
  isRoleAllowedForPath,
  isSafeRedirectPath,
} from '../utils/roleRoutes';

describe('QA Frontend: Navigation, Security, Simulations & Reusable UI Components', () => {
  describe('Navigation & Open-Redirect Security', () => {
    it('prevents protocol-relative and external redirect URLs', () => {
      expect(isSafeRedirectPath('/student/experiments')).toBe(true);
      expect(isSafeRedirectPath('/teacher/submissions?page=2')).toBe(true);

      expect(isSafeRedirectPath('//evil.com/phish')).toBe(false);
      expect(isSafeRedirectPath('https://evil.com')).toBe(false);
      expect(isSafeRedirectPath('/\\evil.com')).toBe(false);
      expect(isSafeRedirectPath('')).toBe(false);
      expect(isSafeRedirectPath(null)).toBe(false);
    });

    it('maps every role to its own isolated dashboard home route', () => {
      expect(getHomeRouteForRole('student')).toBe('/student');
      expect(getHomeRouteForRole('teacher')).toBe('/teacher');
      expect(getHomeRouteForRole('school_admin')).toBe('/school-admin');
      expect(getHomeRouteForRole('platform_admin')).toBe('/platform-admin');

      for (const [role, home] of Object.entries(ROLE_HOME_ROUTES)) {
        expect(isRoleAllowedForPath(home, role as keyof typeof ROLE_HOME_ROUTES)).toBe(true);
      }

      expect(isRoleAllowedForPath('/platform-admin/users', 'student')).toBe(false);
      expect(isRoleAllowedForPath('/school-admin/reports', 'teacher')).toBe(false);
      expect(isRoleAllowedForPath('/teacher/submissions', 'school_admin')).toBe(false);
    });
  });

  describe('Simulation Boundary Clamping & Reset Consistency', () => {
    it('clamps extreme and invalid control inputs across all four lab engines', () => {
      let p = pendulumEngine.createInitialState({ lengthM: -50, initialAngleDeg: 180 });
      expect(p.params.lengthM).toBe(0.3);
      expect(p.params.initialAngleDeg).toBe(60);

      p = pendulumEngine.applyParamChange(p, 'massKg', Number.NaN);
      expect(p.params.massKg).toBe(1.0);

      let c = ohmsLawEngine.createInitialState({ voltageV: 999, r1Ohm: 0 });
      expect(c.params.voltageV).toBe(24);
      expect(c.params.r1Ohm).toBe(5);
      c = ohmsLawEngine.applyParamChange(c, 'circuitMode', 'invalid_topology');
      expect(c.params.circuitMode).toBe('series');

      const t = titrationEngine.createInitialState({ indicator: 'unknown_dye' });
      expect(t.params.indicator).toBe('phenolphthalein');

      let e = enzymeKineticsEngine.createInitialState({ temperatureC: 500, pH: -4 });
      expect(e.params.temperatureC).toBe(80);
      expect(e.params.pH).toBe(2.0);
      e = enzymeKineticsEngine.applyParamChange(e, 'substrateMm', 999);
      expect(e.params.substrateMm).toBe(100);
    });

    it('restores initial time, history, and outputs cleanly on reset/restart', () => {
      let state = pendulumEngine.createInitialState({ lengthM: 1.5 });
      for (let i = 0; i < 20; i += 1) {
        state = pendulumEngine.step(state, 0.03);
      }
      expect(state.timeS).toBeGreaterThan(0.4);
      expect(state.history.length).toBeGreaterThan(5);

      const reset = pendulumEngine.createInitialState(state.params);
      expect(reset.timeS).toBe(0);
      expect(reset.stepCount).toBe(0);
      expect(reset.history).toHaveLength(1);
      expect(reset.params.lengthM).toBe(1.5);
    });
  });

  describe('UI Components, States & Simulation Player SSR Rendering', () => {
    it('renders loading, empty, error states and interactive buttons with accessible markup', () => {
      const loadingHtml = renderToStaticMarkup(
        React.createElement(LoadingState, { label: 'Loading laboratory metrics...' })
      );
      expect(loadingHtml).toContain('Loading laboratory metrics...');
      expect(loadingHtml).toContain('role="status"');

      const emptyHtml = renderToStaticMarkup(
        React.createElement(EmptyState, {
          title: 'No experiments found',
          description: 'Try clearing filters.',
        })
      );
      expect(emptyHtml).toContain('No experiments found');

      const errorHtml = renderToStaticMarkup(
        React.createElement(ErrorState, {
          message: 'Network timeout',
          onRetry: () => {},
        })
      );
      expect(errorHtml).toContain('Network timeout');
      expect(errorHtml).toContain('Retry');

      const btnHtml = renderToStaticMarkup(
        React.createElement(Button, { loading: true }, 'Submit')
      );
      expect(btnHtml).toContain('disabled');

      const badgeHtml = renderToStaticMarkup(
        React.createElement(StatusBadge, { tone: 'healthy', label: 'approved' })
      );
      expect(badgeHtml).toContain('approved');
    });

    it('renders reporting charts and filter bar accurately with empty and populated telemetry', () => {
      const trendHtml = renderToStaticMarkup(
        React.createElement(CompletionTrendChart, {
          data: [{ date: '2026-11-30', totalRuns: 10, completedRuns: 8 }],
        })
      );
      expect(trendHtml).toContain('2026-11-30');
      expect(trendHtml).toContain('8/10 completed');

      const scoreHtml = renderToStaticMarkup(
        React.createElement(ScoreTrendChart, {
          data: [
            {
              submissionId: 's1',
              date: '2026-11-30',
              experimentTitle: 'Pendulum Lab',
              subject: 'physics',
              score: 92,
              maxScore: 100,
            },
          ],
        })
      );
      expect(scoreHtml).toContain('92%');

      const subjectHtml = renderToStaticMarkup(
        React.createElement(SubjectPerformanceBars, {
          items: [{ subject: 'chemistry', totalRuns: 5, completedRuns: 4, avgScore: 88 }],
        })
      );
      expect(subjectHtml).toContain('chemistry');
      expect(subjectHtml).toContain('Avg Score: 88%');

      const filterHtml = renderToStaticMarkup(
        React.createElement(ReportFilterBar, {
          filters: { classId: '', subject: '', startDate: '', endDate: '' },
          onChange: () => {},
          onReset: () => {},
          onExport: () => {},
          exportDisabledReason: 'Disabled by policy',
        })
      );
      expect(filterHtml).toContain('Disabled by policy');
    });

    it('renders ReusableSimulationPlayer for Physics, Chemistry, Biology, and Custom fallback labs', () => {
      const labs = [
        { _id: 'e1', title: 'Pendulum Lab', simulationKey: 'pendulum-gravity' },
        { _id: 'e2', title: 'Titration Lab', simulationKey: 'acid-base-titration' },
        { _id: 'e3', title: 'Enzyme Kinetics', simulationKey: 'enzyme-kinetics' },
        { _id: 'e4', title: 'DC Circuits Lab', simulationKey: 'ohms-law-circuit' },
        { _id: 'e5', title: 'Optics Lab', simulationKey: 'custom-unregistered' },
      ];

      for (const exp of labs) {
        const html = renderToStaticMarkup(
          React.createElement(ReusableSimulationPlayer, {
            experiment: exp,
            onCaptureMeasurement: () => {},
          })
        );
        expect(html).toContain('Record Observation');
        expect(html).toContain('Reset');
        expect(html).toContain('Restart');
      }
    });
  });

  describe('Session Refresh & Expiry Notification', () => {
    it('retries silently on refresh success, notifies on failed refresh, and skips refresh on change-password', async () => {
      const originalFetch = globalThis.fetch;
      let expiredCount = 0;
      const unsubscribe = subscribeSessionExpired(() => {
        expiredCount += 1;
      });

      try {
        // 1. 401 -> /auth/refresh 200 -> retry 200 (no session-expired event)
        let reportsCalls = 0;
        globalThis.fetch = (async (input: RequestInfo | URL) => {
          const url = String(input);
          if (url.endsWith('/auth/refresh')) {
            return new Response(JSON.stringify({ success: true, data: {} }), {
              status: 200,
              headers: { 'content-type': 'application/json' },
            });
          }
          reportsCalls += 1;
          if (reportsCalls === 1) {
            return new Response(
              JSON.stringify({
                success: false,
                error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
              }),
              { status: 401, headers: { 'content-type': 'application/json' } }
            );
          }
          return new Response(JSON.stringify({ success: true, data: { ok: true } }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }) as typeof fetch;

        const refreshedOk = await apiRequest<{ ok: boolean }>('/student/reports');
        expect(refreshedOk.body.data.ok).toBe(true);
        expect(expiredCount).toBe(0);

        // 2. 401 -> /auth/refresh 401 -> notifies session-expired listener once
        globalThis.fetch = (async () =>
          new Response(
            JSON.stringify({
              success: false,
              error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
            }),
            { status: 401, headers: { 'content-type': 'application/json' } }
          )) as typeof fetch;

        await expect(apiRequest('/student/reports')).rejects.toThrow('Authentication required');
        expect(expiredCount).toBe(1);

        // 3. 401 on /auth/change-password skips refresh and preserves auth state
        let refreshCalled = false;
        globalThis.fetch = (async (input: RequestInfo | URL) => {
          if (String(input).endsWith('/auth/refresh')) refreshCalled = true;
          return new Response(
            JSON.stringify({
              success: false,
              error: { code: 'INVALID_CREDENTIALS', message: 'Current password is incorrect' },
            }),
            { status: 401, headers: { 'content-type': 'application/json' } }
          );
        }) as typeof fetch;

        await expect(
          apiRequest('/auth/change-password', {
            method: 'PATCH',
            body: { currentPassword: 'wrong', newPassword: 'Password123!' },
          })
        ).rejects.toThrow('Current password is incorrect');
        expect(refreshCalled).toBe(false);
        expect(expiredCount).toBe(1);
      } finally {
        unsubscribe();
        globalThis.fetch = originalFetch;
      }
    });
  });
});
