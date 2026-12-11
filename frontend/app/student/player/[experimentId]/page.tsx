'use client';

import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import * as React from 'react';
import { StudentShell } from '@/components/layout/StudentShell';
import {
  CapturedMeasurement,
  SimulationPlayer,
} from '@/components/simulations/SimulationPlayer';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  fetchStudentAssignmentById,
  fetchStudentExperimentById,
  restartStudentSubmission,
  saveStudentSubmissionDraft,
  startStudentExperimentSession,
  submitStudentExperimentResults,
} from '@/services/student.service';
import { ExperimentRecord, StudentSubmissionRecord } from '@/types/api';
import { cn } from '@/utils/cn';

function formatElapsedTimestamp(startedAtMs: number): string {
  const totalSec = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000));
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `00:${mins}:${secs}`;
}

function PlayerWorkspace() {
  const params = useParams<{ experimentId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const assignmentId = searchParams.get('assignmentId');

  const [experiment, setExperiment] = React.useState<ExperimentRecord | null>(null);
  const [assignmentTitle, setAssignmentTitle] = React.useState<string | null>(null);
  const [assignmentInstructions, setAssignmentInstructions] = React.useState<string | null>(null);
  const [submission, setSubmission] = React.useState<StudentSubmissionRecord | null>(null);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [banner, setBanner] = React.useState<{ tone: 'info' | 'error'; text: string } | null>(
    null
  );

  // Notebook state
  const [activeTab, setActiveTab] = React.useState<'guide' | 'observations' | 'submit'>(
    'observations'
  );
  const [observations, setObservations] = React.useState<
    Array<{ timestamp: string; note: string; metric?: string }>
  >([]);
  const [measurements, setMeasurements] = React.useState<
    Array<{
      trialIndex: number;
      inputs: Record<string, unknown>;
      outputs: Record<string, unknown>;
    }>
  >([]);
  const [answers, setAnswers] = React.useState<Array<{ question: string; answer: string }>>([]);
  const [conclusion, setConclusion] = React.useState('');
  const [newObsNote, setNewObsNote] = React.useState('');

  const [resetSignal, setResetSignal] = React.useState(0);
  const [savingDraft, setSavingDraft] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [confirmRestartOpen, setConfirmRestartOpen] = React.useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = React.useState(false);

  const startedAtRef = React.useRef<number>(Date.now());

  const initSession = React.useCallback(async () => {
    if (!params.experimentId) return;
    setLoading(true);
    setError(null);
    try {
      const exp = await fetchStudentExperimentById(params.experimentId);
      setExperiment(exp);

      if (assignmentId) {
        const assign = await fetchStudentAssignmentById(assignmentId);
        setAssignmentTitle(assign.title);
        setAssignmentInstructions(assign.instructions ?? null);
      }

      const session = await startStudentExperimentSession({
        experimentId: params.experimentId,
        assignmentId: assignmentId || null,
      });
      setSubmission(session);
      setObservations(session.observations ?? []);
      setMeasurements(session.measurements ?? []);
      setAnswers(
        session.answers && session.answers.length > 0
          ? session.answers
          : (exp.questions ?? []).map((q) => ({ question: q.prompt, answer: '' }))
      );
      setConclusion(session.conclusion ?? '');
      startedAtRef.current = Date.now();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to start experiment session.'
      );
    } finally {
      setLoading(false);
    }
  }, [params.experimentId, assignmentId]);

  React.useEffect(() => {
    void initSession();
  }, [initSession]);

  const isLocked = Boolean(submission && submission.status !== 'in_progress');

  function handleCaptureMeasurement(measurement: CapturedMeasurement) {
    if (isLocked) return;
    const trialIndex = measurements.length + 1;
    setMeasurements((prev) => [
      ...prev,
      {
        trialIndex,
        inputs: measurement.inputs,
        outputs: measurement.outputs,
      },
    ]);
    setObservations((prev) => [
      ...prev,
      {
        timestamp: formatElapsedTimestamp(startedAtRef.current),
        note: `Trial #${trialIndex}: ${measurement.summaryNote}`,
        metric: `Trial ${trialIndex}`,
      },
    ]);
    setBanner({
      tone: 'info',
      text: `Captured Trial #${trialIndex} into your lab notebook.`,
    });
  }

  function handleAddManualObservation() {
    const trimmed = newObsNote.trim();
    if (!trimmed || isLocked) return;
    setObservations((prev) => [
      ...prev,
      {
        timestamp: formatElapsedTimestamp(startedAtRef.current),
        note: trimmed,
      },
    ]);
    setNewObsNote('');
  }

  async function handleSaveDraft() {
    if (!submission || isLocked) return;
    setSavingDraft(true);
    setBanner(null);
    try {
      const elapsedMins = Math.max(
        1,
        Math.round((Date.now() - startedAtRef.current) / 60000)
      );
      const updated = await saveStudentSubmissionDraft(submission._id, {
        observations,
        measurements,
        answers,
        conclusion,
        durationMinutes: elapsedMins,
      });
      setSubmission(updated);
      setBanner({ tone: 'info', text: 'Draft saved to your lab notebook.' });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof ApiClientError ? err.message : 'Failed to save draft.',
      });
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleConfirmRestart() {
    if (!submission || isLocked) return;
    try {
      const updated = await restartStudentSubmission(submission._id);
      setSubmission(updated);
      setObservations([]);
      setMeasurements([]);
      startedAtRef.current = Date.now();
      setResetSignal((n) => n + 1);
      setConfirmRestartOpen(false);
      setBanner({
        tone: 'info',
        text: 'Experiment restarted. Simulation controls and recorded trials reset.',
      });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof ApiClientError ? err.message : 'Unable to restart experiment.',
      });
      setConfirmRestartOpen(false);
    }
  }

  async function handleConfirmSubmit() {
    if (!submission || isLocked) return;
    setSubmitting(true);
    setBanner(null);
    try {
      const elapsedMins = Math.max(
        1,
        Math.round((Date.now() - startedAtRef.current) / 60000)
      );
      const submitted = await submitStudentExperimentResults(submission._id, {
        observations,
        measurements,
        answers,
        conclusion: conclusion.trim(),
        durationMinutes: elapsedMins,
      });
      setSubmission(submitted);
      setConfirmSubmitOpen(false);
      setBanner({
        tone: 'info',
        text: 'Experiment submitted! Redirecting to your Progress & Feedback page...',
      });
      setTimeout(() => router.push('/student/progress'), 1000);
    } catch (err) {
      setBanner({
        tone: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Please ensure you have at least 1 observation and a conclusion.',
      });
      setConfirmSubmitOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <StudentShell
      title={experiment?.title ?? 'Virtual Experiment Player'}
      subtitle={
        assignmentTitle
          ? `Assignment: ${assignmentTitle}`
          : experiment
            ? `${experiment.subject.toUpperCase()} • Self-Guided Lab`
            : 'Interactive virtual science laboratory'
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={experiment ? `/student/experiments/${experiment._id}` : '/student/experiments'}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#CDDBD2] bg-white px-3 text-xs font-medium text-[#3B4D61] hover:bg-[#F4F8F6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Details
          </Link>
          {!isLocked && submission && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setConfirmRestartOpen(true)}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restart Experiment
              </Button>
              <Button
                size="sm"
                variant="secondary"
                loading={savingDraft}
                onClick={() => void handleSaveDraft()}
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                Save Draft
              </Button>
            </>
          )}
        </div>
      }
    >
      {loading ? (
        <LoadingState label="Initializing virtual laboratory..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void initSession()} />
      ) : !experiment || !submission ? (
        <ErrorState message="Experiment session could not be initialized." />
      ) : (
        <div className="space-y-4">
          {isLocked && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>
                  This experiment has been submitted (status: <strong>{submission.status}</strong>).
                  You can still explore the simulation, and view your report in Progress &amp; Feedback.
                </span>
              </div>
              <Link href="/student/progress" className="font-semibold underline">
                View Submission &rarr;
              </Link>
            </div>
          )}

          {banner && (
            <div
              role="status"
              className={cn(
                'rounded-xl border px-4 py-2.5 text-xs font-medium',
                banner.tone === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-[#CAE2D5] bg-[#EAF5F0] text-sky-900'
              )}
            >
              {banner.text}
            </div>
          )}

          {assignmentInstructions && (
            <div className="rounded-xl border border-[#DBD8F2] bg-[#F0EFFA] px-4 py-3 text-xs text-indigo-950">
              <span className="font-semibold">Teacher Instructions:</span> {assignmentInstructions}
            </div>
          )}

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            {/* Left: Interactive Simulation */}
            <Card>
              <CardHeader>
                <CardTitle>Interactive Laboratory Bench</CardTitle>
                <StatusBadge
                  tone={isLocked ? 'healthy' : 'warning'}
                  label={isLocked ? submission.status : 'In Progress'}
                />
              </CardHeader>
              <CardContent>
                <SimulationPlayer
                  experiment={experiment}
                  onCaptureMeasurement={handleCaptureMeasurement}
                  resetSignal={resetSignal}
                />
              </CardContent>
            </Card>

            {/* Right: Lab Guide, Observations & Submission */}
            <Card>
              <CardHeader className="border-b border-[#EDF3EF] pb-3">
                <div role="tablist" aria-label="Lab notebook sections" className="flex flex-wrap gap-1.5">
                  {[
                    { key: 'observations' as const, label: `Observations (${observations.length})` },
                    { key: 'submit' as const, label: 'Questions & Submit' },
                    { key: 'guide' as const, label: 'Lab Guide' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      role="tab"
                      aria-selected={activeTab === tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key)}
                      className={cn(
                        'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                        activeTab === tab.key
                          ? 'bg-[#2E8B68] text-white'
                          : 'bg-[#EDF3EF] text-[#3B4D61] hover:bg-slate-200'
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-2 text-xs">
                {activeTab === 'guide' && (
                  <div className="space-y-3">
                    <div>
                      <h3 className="font-semibold text-[#1B2838]">Safety Rules</h3>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-[#4E6073]">
                        {experiment.safetyInstructions.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold text-[#1B2838]">Procedure Steps</h3>
                      <ol className="mt-1 list-decimal space-y-1 pl-4 text-[#4E6073]">
                        {experiment.procedureSteps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}

                {activeTab === 'observations' && (
                  <div className="space-y-4">
                    {!isLocked && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newObsNote}
                          onChange={(e) => setNewObsNote(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddManualObservation();
                            }
                          }}
                          placeholder="Record an observation from the simulation..."
                          aria-label="New observation note"
                          className="h-9 flex-1 rounded-lg border border-[#CDDBD2] px-3 text-xs"
                        />
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={handleAddManualObservation}
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add
                        </Button>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <h3 className="font-semibold text-[#27384B] uppercase">
                        Observation Log ({observations.length})
                      </h3>
                      {observations.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-[#E1EAE4] p-4 text-center text-[#6E7F91]">
                          Click &ldquo;Capture Measurement&rdquo; in the simulation or add notes
                          above.
                        </p>
                      ) : (
                        <ul className="max-h-56 space-y-1.5 overflow-y-auto">
                          {observations.map((obs, idx) => (
                            <li
                              key={idx}
                              className="flex items-start justify-between gap-2 rounded-lg bg-[#F8FBF9] p-2.5"
                            >
                              <span>
                                <span className="font-mono text-[#7D8E9E]">
                                  [{obs.timestamp}]
                                </span>{' '}
                                <span className="text-[#27384B]">{obs.note}</span>
                              </span>
                              {!isLocked && (
                                <button
                                  type="button"
                                  aria-label="Delete observation"
                                  onClick={() =>
                                    setObservations((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  className="text-[#7D8E9E] hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {measurements.length > 0 && (
                      <div className="space-y-1.5">
                        <h3 className="flex items-center gap-1.5 font-semibold text-[#27384B] uppercase">
                          <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                          Captured Trials ({measurements.length})
                        </h3>
                        <div className="max-h-40 overflow-y-auto rounded-lg border border-[#E1EAE4]">
                          <table className="w-full text-left text-[11px]">
                            <thead className="bg-[#F8FBF9] text-[#4E6073]">
                              <tr>
                                <th className="px-2.5 py-1.5">Trial</th>
                                <th className="px-2.5 py-1.5">Inputs</th>
                                <th className="px-2.5 py-1.5">Outputs</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EDF3EF]">
                              {measurements.map((m) => (
                                <tr key={m.trialIndex}>
                                  <td className="px-2.5 py-1.5 font-medium">#{m.trialIndex}</td>
                                  <td className="px-2.5 py-1.5 text-[#4E6073]">
                                    {Object.entries(m.inputs)
                                      .map(([k, v]) => `${k}=${String(v)}`)
                                      .join(', ')}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-[#27384B]">
                                    {Object.entries(m.outputs)
                                      .map(([k, v]) => `${k}=${String(v)}`)
                                      .join(', ')}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'submit' && (
                  <div className="space-y-4">
                    {answers.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-semibold text-[#27384B] uppercase">
                          Analysis Questions
                        </h3>
                        {answers.map((item, idx) => (
                          <div key={idx} className="space-y-1">
                            <label className="block font-medium text-[#27384B]">
                              {idx + 1}. {item.question}
                            </label>
                            <textarea
                              rows={2}
                              disabled={isLocked}
                              value={item.answer}
                              onChange={(e) => {
                                const val = e.target.value;
                                setAnswers((prev) =>
                                  prev.map((a, i) => (i === idx ? { ...a, answer: val } : a))
                                );
                              }}
                              placeholder="Type your answer..."
                              className="w-full rounded-lg border border-[#CDDBD2] p-2 text-xs text-[#1B2838] disabled:bg-[#F8FBF9]"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-1">
                      <label htmlFor="lab-conclusion" className="block font-semibold text-[#27384B] uppercase">
                        Conclusion (min 10 characters)
                      </label>
                      <textarea
                        id="lab-conclusion"
                        rows={4}
                        disabled={isLocked}
                        value={conclusion}
                        onChange={(e) => setConclusion(e.target.value)}
                        placeholder="Summarize what you observed and how your data supports or refutes the theory..."
                        className="w-full rounded-lg border border-[#CDDBD2] p-2.5 text-xs text-[#1B2838] disabled:bg-[#F8FBF9]"
                      />
                    </div>

                    {!isLocked && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF3EF] pt-3">
                        <span className="text-[11px] text-[#6E7F91]">
                          {observations.length} observation(s) recorded
                        </span>
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={observations.length === 0 || conclusion.trim().length < 10}
                          onClick={() => setConfirmSubmitOpen(true)}
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          Submit Experiment Results
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmRestartOpen}
        onClose={() => setConfirmRestartOpen(false)}
        onConfirm={handleConfirmRestart}
        confirmLabel="Restart Lab"
        destructive
        title="Restart Experiment?"
        description="Restarting resets the simulation and clears your unsaved trial measurements and observations for this session."
      />

      <ConfirmDialog
        open={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        onConfirm={handleConfirmSubmit}
        loading={submitting}
        destructive={false}
        confirmLabel="Submit Results"
        title="Submit Experiment Results?"
        description="Once submitted, your observations, answers, and conclusion are sent to your teacher for review and cannot be edited."
      />
    </StudentShell>
  );
}

export default function StudentPlayerPage() {
  return (
    <React.Suspense
      fallback={
        <StudentShell title="Virtual Experiment Player">
          <LoadingState label="Loading experiment player..." />
        </StudentShell>
      }
    >
      <PlayerWorkspace />
    </React.Suspense>
  );
}
