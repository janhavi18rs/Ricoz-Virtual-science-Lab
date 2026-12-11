'use client';

import { Database, RefreshCw, Send, Server } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardFooter, CardTitle } from '@/components/ui/Card';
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
    <section aria-label="System connectivity diagnostics" className="grid gap-5 md:grid-cols-2">
      <Card className="overflow-hidden p-0 sm:p-0">
        <div className="border-b border-[#E3EFE8] bg-gradient-to-r from-[#EAF5F0] via-[#F2F9F5] to-white px-5 pt-5 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#CAE2D5] bg-white text-[#2E8B68] shadow-[0_2px_8px_-3px_rgba(46,139,104,0.25)]">
                <Server className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>Express.js Backend API</CardTitle>
                <p className="mt-0.5 text-xs text-[#6E7F91]">API Endpoint &amp; Process Telemetry</p>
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
          </div>
          <div className="mt-3 rounded-xl border border-[#D8E8DF] bg-white/90 px-3 py-1.5 font-mono text-xs text-[#1F644A] break-all">
            {getApiBaseUrl()}/health
          </div>
        </div>

        <CardContent className="space-y-4 px-5 pt-4">
          {error ? (
            <div className="rounded-xl border border-[#F4CFD5] bg-[#FDF0F2] p-3.5 text-xs text-[#7F2536]">
              <p className="font-semibold">Backend Connection Failed</p>
              <p className="mt-1 break-words">{error}</p>
              <p className="mt-2 text-[#9C3244]">
                Ensure the Express server is running on{' '}
                <code className="rounded bg-[#FBE2E6] px-1.5 py-0.5">{getApiBaseUrl()}</code>.
              </p>
            </div>
          ) : report ? (
            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#E7EFEA] bg-[#F8FBF9] p-3.5 text-xs">
              <div>
                <dt className="text-[#6E7F91]">Service</dt>
                <dd className="mt-0.5 font-semibold text-[#1B2838]">{report.service}</dd>
              </div>
              <div>
                <dt className="text-[#6E7F91]">Environment</dt>
                <dd className="mt-0.5 font-semibold text-[#1B2838]">{report.environment}</dd>
              </div>
              <div>
                <dt className="text-[#6E7F91]">Uptime</dt>
                <dd className="mt-0.5 font-semibold text-[#1B2838]">
                  {formatUptime(report.uptimeSeconds)}
                </dd>
              </div>
              <div>
                <dt className="text-[#6E7F91]">Checked At</dt>
                <dd className="mt-0.5 truncate font-semibold text-[#1B2838]">
                  {new Date(report.timestamp).toLocaleTimeString()}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-xs text-[#6E7F91]">Querying Express health endpoint...</p>
          )}
        </CardContent>

        <CardFooter className="mt-0 px-5 pb-5">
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

      <Card className="overflow-hidden p-0 sm:p-0">
        <div className="border-b border-[#E4E1F4] bg-gradient-to-r from-[#F0EFFA] via-[#F7F6FC] to-white px-5 pt-5 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DBD8F2] bg-white text-[#555288] shadow-[0_2px_8px_-3px_rgba(85,82,136,0.2)]">
                <Database className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>MongoDB &amp; Request Validation</CardTitle>
                <p className="mt-0.5 text-xs text-[#6E7F91]">Mongoose readiness &amp; Zod error handling</p>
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
          </div>
        </div>

        <CardContent className="space-y-4 px-5 pt-4">
          <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#E9E7F4] bg-[#FAFAFE] p-3.5 text-xs">
            <div>
              <dt className="text-[#6E7F91]">Driver State</dt>
              <dd className="mt-0.5 font-semibold text-[#1B2838]">
                {report?.database.state ?? 'unknown'}
              </dd>
            </div>
            <div>
              <dt className="text-[#6E7F91]">Database</dt>
              <dd className="mt-0.5 font-semibold text-[#1B2838]">
                {report?.database.databaseName ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#6E7F91]">Ping Latency</dt>
              <dd className="mt-0.5 font-semibold text-[#1B2838]">
                {report?.database.latencyMs !== null && report?.database.latencyMs !== undefined
                  ? `${report.database.latencyMs} ms`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#6E7F91]">Write Probe</dt>
              <dd className="mt-0.5 font-semibold text-[#1B2838]">
                {report?.database.writeProbeOk === undefined
                  ? 'Not run'
                  : report.database.writeProbeOk
                    ? 'Verified'
                    : 'Failed'}
              </dd>
            </div>
          </dl>

          {validationOutput && (
            <div className="rounded-xl border border-[#E1EAE4] bg-[#F8FBF9] p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#1B2838]">Validation Endpoint Result</span>
                <StatusBadge tone={validationOutput.tone} label={validationOutput.summary} />
              </div>
              <p className="mt-1.5 break-all text-[#4E6073]">{validationOutput.detail}</p>
            </div>
          )}
        </CardContent>

        <CardFooter className="mt-0 px-5 pb-5">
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
