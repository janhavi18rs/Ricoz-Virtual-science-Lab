'use client';

import { Database, RefreshCw, Send, Server } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import { useBackendHealth } from '@/hooks/useBackendHealth';
import { ApiClientError, getApiBaseUrl } from '@/services/apiClient';
import { testBackendValidation } from '@/services/health.service';
import { LabSubject } from '@/types/api';
import { formatUptime } from '@/utils/cn';

export function SystemHealthPanel() {
  const { loading, httpStatus, report, error, refresh } = useBackendHealth();
  const [validationOutput, setValidationOutput] = React.useState<{
    tone: StatusTone;
    summary: string;
    detail: string;
  } | null>(null);
  const [testingValidation, setTestingValidation] = React.useState(false);

  const apiTone: StatusTone = loading
    ? 'neutral'
    : error
      ? 'error'
      : report?.status === 'ok'
        ? 'healthy'
        : 'warning';

  const dbTone: StatusTone = loading
    ? 'neutral'
    : report?.database.connected
      ? 'healthy'
      : error
        ? 'neutral'
        : 'error';

  async function handleRunValidationTest(validPayload: boolean) {
    setTestingValidation(true);
    try {
      const payload = validPayload
        ? { clientName: 'Next.js Foundation Client', subject: 'physics' as LabSubject }
        : { clientName: 'X', subject: 'invalid_subject' as LabSubject };

      const result = await testBackendValidation(payload);
      setValidationOutput({
        tone: 'healthy',
        summary: '200 OK — Payload validated',
        detail: `Validated ${result.received.clientName} (${result.received.subject}) at ${result.validatedAt}`,
      });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setValidationOutput({
          tone: 'warning',
          summary: `${err.status} ${err.code}`,
          detail: `${err.message}: ${JSON.stringify(err.details)}`,
        });
      } else {
        setValidationOutput({
          tone: 'error',
          summary: 'Network Error',
          detail: err instanceof Error ? err.message : 'Unable to reach backend',
        });
      }
    } finally {
      setTestingValidation(false);
    }
  }

  return (
    <section aria-label="System connectivity diagnostics" className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <Server className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>Express.js Backend API</CardTitle>
              <p className="text-xs text-slate-500">{getApiBaseUrl()}/health</p>
            </div>
          </div>
          <StatusBadge
            tone={apiTone}
            label={
              loading
                ? 'Checking...'
                : error
                  ? 'Unreachable'
                  : `HTTP ${httpStatus ?? 200} (${report?.status ?? 'unknown'})`
            }
          />
        </CardHeader>

        <CardContent className="space-y-3">
          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <p className="font-semibold">Backend Connection Failed</p>
              <p className="mt-1 break-words">{error}</p>
              <p className="mt-2 text-rose-700">
                Ensure the Express server is running on{' '}
                <code className="rounded bg-rose-100 px-1 py-0.5">{getApiBaseUrl()}</code>.
              </p>
            </div>
          ) : report ? (
            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs">
              <div>
                <dt className="text-slate-500">Service</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{report.service}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Environment</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{report.environment}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Uptime</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {formatUptime(report.uptimeSeconds)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Checked At</dt>
                <dd className="mt-0.5 truncate font-medium text-slate-900">
                  {new Date(report.timestamp).toLocaleTimeString()}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-xs text-slate-500">Querying Express health endpoint...</p>
          )}
        </CardContent>

        <CardFooter>
          <Button
            size="sm"
            variant="outline"
            loading={loading}
            onClick={() => void refresh('ping')}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh Ping
          </Button>
          <Button
            size="sm"
            variant="primary"
            loading={loading}
            onClick={() => void refresh('write')}
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            Run DB Write Probe
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Database className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>MongoDB &amp; Request Validation</CardTitle>
              <p className="text-xs text-slate-500">Mongoose readiness &amp; Zod error handling</p>
            </div>
          </div>
          <StatusBadge
            tone={dbTone}
            label={
              loading
                ? 'Checking...'
                : report?.database.connected
                  ? 'Connected'
                  : error
                    ? 'Unknown'
                    : 'Disconnected'
            }
          />
        </CardHeader>

        <CardContent className="space-y-3">
          <dl className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs">
            <div>
              <dt className="text-slate-500">Driver State</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {report?.database.state ?? 'unknown'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Database</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {report?.database.databaseName ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Ping Latency</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {report?.database.latencyMs !== null && report?.database.latencyMs !== undefined
                  ? `${report.database.latencyMs} ms`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Write Probe</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {report?.database.writeProbeOk === undefined
                  ? 'Not run'
                  : report.database.writeProbeOk
                    ? 'Verified'
                    : 'Failed'}
              </dd>
            </div>
          </dl>

          {validationOutput && (
            <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800">Validation Endpoint Result</span>
                <StatusBadge tone={validationOutput.tone} label={validationOutput.summary} />
              </div>
              <p className="mt-1.5 break-all text-slate-600">{validationOutput.detail}</p>
            </div>
          )}
        </CardContent>

        <CardFooter>
          <Button
            size="sm"
            variant="secondary"
            loading={testingValidation}
            onClick={() => void handleRunValidationTest(true)}
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Test Valid Request
          </Button>
          <Button
            size="sm"
            variant="outline"
            loading={testingValidation}
            onClick={() => void handleRunValidationTest(false)}
          >
            Trigger 400 Validation Error
          </Button>
        </CardFooter>
      </Card>
    </section>
  );
}
