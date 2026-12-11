'use client';

import {
  ArrowLeft,
  BookOpen,
  CheckSquare,
  Clock,
  FlaskConical,
  ListChecks,
  PlayCircle,
  ShieldAlert,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import * as React from 'react';
import { StudentShell } from '@/components/layout/StudentShell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import { fetchStudentExperimentById } from '@/services/student.service';
import { ExperimentRecord } from '@/types/api';

function ExperimentDetailsContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const assignmentId = searchParams.get('assignmentId');

  const [experiment, setExperiment] = React.useState<ExperimentRecord | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadDetails = React.useCallback(async () => {
    if (!params.id) return;
    setLoading(true);
    setError(null);
    try {
      const exp = await fetchStudentExperimentById(params.id);
      setExperiment(exp);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load experiment details.'
      );
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  React.useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const playerHref = experiment
    ? `/student/player/${experiment._id}${assignmentId ? `?assignmentId=${assignmentId}` : ''}`
    : '/student/experiments';

  return (
    <StudentShell
      title={experiment?.title ?? 'Experiment Details'}
      subtitle={
        experiment
          ? `${experiment.subject.toUpperCase()} • ${experiment.topic || 'General'} • ${experiment.gradeLevels.join(', ')}`
          : 'Review learning objectives, theory, safety rules, and instructions before starting.'
      }
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/student/experiments"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CDDBD2] bg-white px-3 text-xs font-medium text-[#3B4D61] hover:bg-[#F4F8F6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Catalogue
          </Link>
          {experiment && (
            <Link
              href={playerHref}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#2E8B68] px-3.5 text-xs font-medium text-white hover:bg-[#247154]"
            >
              <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Start Experiment
            </Link>
          )}
        </div>
      }
    >
      {loading ? (
        <LoadingState label="Loading experiment details..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadDetails()} />
      ) : !experiment ? (
        <ErrorState message="Experiment not found." />
      ) : (
        <div className="space-y-6">
          {/* Metadata Overview */}
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge tone="neutral" label={experiment.subject} />
                <StatusBadge tone="neutral" label={experiment.topic || 'General'} />
                <StatusBadge tone="healthy" label={experiment.difficulty} />
              </div>
              <div className="flex items-center gap-2 font-medium text-[#3B4D61]">
                <Clock className="h-4 w-4 text-[#2E8B68]" aria-hidden="true" />
                <span>Estimated Completion Time: {experiment.estimatedDurationMinutes} minutes</span>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Learning Objectives & Prerequisites */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <CardTitle>Learning Objectives</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-xs leading-relaxed">
                {experiment.learningObjectives.length === 0 ? (
                  <p className="text-[#6E7F91]">No specific learning objectives listed.</p>
                ) : (
                  <ul className="list-disc space-y-1.5 pl-5 text-[#3B4D61]">
                    {experiment.learningObjectives.map((obj, idx) => (
                      <li key={idx}>{obj}</li>
                    ))}
                  </ul>
                )}

                <div className="border-t border-[#EDF3EF] pt-3">
                  <h3 className="mb-1.5 font-semibold text-[#1B2838]">Prerequisites</h3>
                  {!experiment.prerequisites || experiment.prerequisites.length === 0 ? (
                    <p className="text-[#6E7F91]">No special prerequisites required.</p>
                  ) : (
                    <ul className="list-disc space-y-1 pl-5 text-[#3B4D61]">
                      {experiment.prerequisites.map((pre, idx) => (
                        <li key={idx}>{pre}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Safety Instructions */}
            <Card className="border-amber-200 bg-amber-50/40">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-700" aria-hidden="true" />
                  <CardTitle className="text-amber-950">Safety Instructions</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-amber-900">
                {experiment.safetyInstructions.length === 0 ? (
                  <p>Follow standard virtual laboratory safety practices and record measurements carefully.</p>
                ) : (
                  <ul className="list-disc space-y-1.5 pl-5">
                    {experiment.safetyInstructions.map((rule, idx) => (
                      <li key={idx}>{rule}</li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Theory & Background */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#2E8B68]" aria-hidden="true" />
                <CardTitle>Theory &amp; Scientific Background</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-[#3B4D61]">
              <p>{experiment.description}</p>
              {experiment.theory && (
                <div className="rounded-lg bg-[#F8FBF9] p-4 text-xs leading-relaxed text-[#27384B]">
                  {experiment.theory}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Step-by-step Instructions */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ListChecks className="h-4 w-4 text-[#555288]" aria-hidden="true" />
                <CardTitle>Step-by-Step Instructions</CardTitle>
              </div>
              <Link
                href={playerHref}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#2E8B68] px-3 text-xs font-medium text-white hover:bg-[#247154]"
              >
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                Open Interactive Lab Player
              </Link>
            </CardHeader>
            <CardContent className="text-xs leading-relaxed text-[#3B4D61]">
              {experiment.procedureSteps.length === 0 ? (
                <p className="text-[#6E7F91]">Launch the experiment player to explore parameters interactively.</p>
              ) : (
                <ol className="list-decimal space-y-2 pl-5">
                  {experiment.procedureSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </StudentShell>
  );
}

export default function StudentExperimentDetailsPage() {
  return (
    <React.Suspense
      fallback={
        <StudentShell title="Experiment Details">
          <LoadingState label="Loading experiment details..." />
        </StudentShell>
      }
    >
      <ExperimentDetailsContent />
    </React.Suspense>
  );
}
