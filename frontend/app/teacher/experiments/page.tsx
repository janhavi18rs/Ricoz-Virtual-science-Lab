'use client';

import { CheckSquare, Clock, Eye, FlaskConical, Search, ShieldAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { TeacherShell } from '@/components/layout/TeacherShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import { fetchPublishedExperiments } from '@/services/teacher.service';
import {
  ExperimentDifficulty,
  ExperimentRecord,
  LabSubject,
  PaginationMeta,
} from '@/types/api';

export default function TeacherExperimentsCataloguePage() {
  const router = useRouter();
  const [experiments, setExperiments] = React.useState<ExperimentRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState('');
  const [subject, setSubject] = React.useState<LabSubject | ''>('');
  const [gradeLevel, setGradeLevel] = React.useState('');
  const [topic, setTopic] = React.useState('');
  const [difficulty, setDifficulty] = React.useState<ExperimentDifficulty | ''>('');
  const [page, setPage] = React.useState(1);

  const [selectedExp, setSelectedExp] = React.useState<ExperimentRecord | null>(null);

  const loadCatalogue = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPublishedExperiments({
        search: search.trim() || undefined,
        subject,
        gradeLevel: gradeLevel || undefined,
        topic: topic.trim() || undefined,
        difficulty,
        page,
        limit: 9,
      });
      setExperiments(res.experiments);
      setMeta(res.meta);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load experiment catalogue.'
      );
    } finally {
      setLoading(false);
    }
  }, [search, subject, gradeLevel, topic, difficulty, page]);

  React.useEffect(() => {
    void loadCatalogue();
  }, [loadCatalogue]);

  return (
    <TeacherShell
      title="Experiment Catalogue"
      subtitle="Browse published Physics, Chemistry, and Biology experiments and inspect objectives and instructions."
    >
      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title or keyword..."
              aria-label="Search experiments"
              className="h-9 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm"
            />
          </div>

          <select
            aria-label="Filter by subject"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value as LabSubject | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">All Subjects</option>
            <option value="physics">Physics</option>
            <option value="chemistry">Chemistry</option>
            <option value="biology">Biology</option>
          </select>

          <select
            aria-label="Filter by grade"
            value={gradeLevel}
            onChange={(e) => {
              setGradeLevel(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">All Grades</option>
            <option value="Grade 9">Grade 9</option>
            <option value="Grade 10">Grade 10</option>
            <option value="Grade 11">Grade 11</option>
            <option value="Grade 12">Grade 12</option>
          </select>

          <input
            type="text"
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by topic (e.g. Enzymology)"
            aria-label="Filter by topic"
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm"
          />

          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value as ExperimentDifficulty | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">All Difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </CardContent>
      </Card>

      {loading && experiments.length === 0 ? (
        <LoadingState label="Loading published experiments..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadCatalogue()} />
      ) : experiments.length === 0 ? (
        <EmptyState
          title="No experiments found"
          description="Try clearing your subject, grade, topic, or difficulty filters."
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {experiments.map((exp) => (
              <Card key={exp._id}>
                <CardHeader>
                  <div className="min-w-0">
                    <CardTitle className="truncate">{exp.title}</CardTitle>
                    <p className="mt-0.5 text-xs capitalize text-slate-500">
                      {exp.subject} &middot; {exp.topic || 'General'}
                    </p>
                  </div>
                  <StatusBadge tone="neutral" label={exp.difficulty} />
                </CardHeader>

                <CardContent className="space-y-2.5 text-xs">
                  <p className="text-slate-600">{exp.summary}</p>
                  <div className="flex flex-wrap items-center gap-2 text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {exp.estimatedDurationMinutes} mins
                    </span>
                    <span>&middot;</span>
                    <span>{exp.gradeLevels.join(', ')}</span>
                  </div>
                </CardContent>

                <CardFooter className="justify-between">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedExp(exp)}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Objectives &amp; Steps
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() =>
                      router.push(`/teacher/assignments?experimentId=${exp._id}`)
                    }
                  >
                    Assign
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        </div>
      )}

      <Modal
        open={Boolean(selectedExp)}
        onClose={() => setSelectedExp(null)}
        title={selectedExp?.title ?? ''}
        subtitle={
          selectedExp
            ? `${selectedExp.subject.toUpperCase()} • ${selectedExp.topic || 'General'} • ${selectedExp.gradeLevels.join(', ')}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {selectedExp && (
          <div className="space-y-4 text-xs leading-relaxed text-slate-700">
            <p className="text-sm text-slate-800">{selectedExp.description}</p>

            <div className="rounded-lg bg-slate-50 p-3">
              <h3 className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-900">
                <CheckSquare className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Learning Objectives
              </h3>
              {selectedExp.learningObjectives.length === 0 ? (
                <p className="text-slate-500">No objectives listed.</p>
              ) : (
                <ul className="list-disc space-y-1 pl-5">
                  {selectedExp.learningObjectives.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
              <h3 className="mb-1.5 flex items-center gap-1.5 font-semibold text-amber-900">
                <ShieldAlert className="h-4 w-4 text-amber-700" aria-hidden="true" />
                Safety Instructions
              </h3>
              {selectedExp.safetyInstructions.length === 0 ? (
                <p className="text-amber-800">Standard virtual laboratory precautions apply.</p>
              ) : (
                <ul className="list-disc space-y-1 pl-5 text-amber-900">
                  {selectedExp.safetyInstructions.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-900">
                <FlaskConical className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Procedure Instructions
              </h3>
              {selectedExp.procedureSteps.length === 0 ? (
                <p className="text-slate-500">No step-by-step procedure listed.</p>
              ) : (
                <ol className="list-decimal space-y-1 pl-5">
                  {selectedExp.procedureSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <Button variant="outline" size="sm" onClick={() => setSelectedExp(null)}>
                Close
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  const id = selectedExp._id;
                  setSelectedExp(null);
                  router.push(`/teacher/assignments?experimentId=${id}`);
                }}
              >
                Assign to Class
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </TeacherShell>
  );
}
