'use client';

import { Atom, Clock, FlaskConical, Microscope, PlayCircle, Search } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { StudentShell } from '@/components/layout/StudentShell';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card';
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
import { cn } from '@/utils/cn';

const SUBJECT_TABS: Array<{
  key: LabSubject | '';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: '', label: 'All Labs', icon: FlaskConical },
  { key: 'physics', label: 'Physics', icon: Atom },
  { key: 'chemistry', label: 'Chemistry', icon: FlaskConical },
  { key: 'biology', label: 'Biology', icon: Microscope },
];

export default function StudentExperimentsCataloguePage() {
  const [experiments, setExperiments] = React.useState<ExperimentRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [subject, setSubject] = React.useState<LabSubject | ''>('');
  const [search, setSearch] = React.useState('');
  const [gradeLevel, setGradeLevel] = React.useState('');
  const [topic, setTopic] = React.useState('');
  const [difficulty, setDifficulty] = React.useState<ExperimentDifficulty | ''>('');
  const [page, setPage] = React.useState(1);

  const loadCatalogue = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPublishedExperiments({
        subject,
        search: search.trim() || undefined,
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
        err instanceof ApiClientError ? err.message : 'Unable to load experiment catalogue.'
      );
    } finally {
      setLoading(false);
    }
  }, [subject, search, gradeLevel, topic, difficulty, page]);

  React.useEffect(() => {
    void loadCatalogue();
  }, [loadCatalogue]);

  return (
    <StudentShell
      title="Experiment Catalogue"
      subtitle="Browse interactive Physics, Chemistry, and Biology virtual laboratories."
    >
      {/* Subject Discipline Tabs */}
      <div role="tablist" aria-label="Filter by laboratory subject" className="flex flex-wrap gap-2">
        {SUBJECT_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = subject === tab.key;
          return (
            <button
              key={tab.label}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => {
                setSubject(tab.key);
                setPage(1);
              }}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors',
                active
                  ? 'border-[#BED9CB] bg-[#2E8B68] text-white shadow-xs'
                  : 'border-[#E1EAE4] bg-white text-[#3B4D61] hover:bg-[#E7F0EB]'
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#7D8E9E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search experiments..."
              aria-label="Search experiments"
              className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-sm"
            />
          </div>

          <select
            aria-label="Filter by grade"
            value={gradeLevel}
            onChange={(e) => {
              setGradeLevel(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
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
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          />

          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value as ExperimentDifficulty | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </CardContent>
      </Card>

      {loading && experiments.length === 0 ? (
        <LoadingState label="Loading virtual experiments..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadCatalogue()} />
      ) : experiments.length === 0 ? (
        <EmptyState
          title="No experiments match your filters"
          description="Try selecting All Labs or clearing your grade, topic, and search filters."
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {experiments.map((exp) => (
              <Card key={exp._id}>
                <CardHeader>
                  <div className="min-w-0">
                    <CardTitle className="truncate">{exp.title}</CardTitle>
                    <p className="mt-0.5 text-xs capitalize text-[#6E7F91]">
                      {exp.subject} &middot; {exp.topic || 'General'}
                    </p>
                  </div>
                  <StatusBadge tone="neutral" label={exp.difficulty} />
                </CardHeader>

                <CardContent className="space-y-2.5 text-xs">
                  <p className="text-[#4E6073]">{exp.summary}</p>
                  <div className="flex flex-wrap items-center gap-2 text-[#6E7F91]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {exp.estimatedDurationMinutes} mins
                    </span>
                    <span>&middot;</span>
                    <span>{exp.gradeLevels.join(', ')}</span>
                  </div>
                </CardContent>

                <CardFooter className="justify-between">
                  <Link
                    href={`/student/experiments/${exp._id}`}
                    className="inline-flex h-8 items-center rounded-lg border border-[#CDDBD2] bg-white px-3 text-xs font-medium text-[#27384B] hover:bg-[#F4F8F6]"
                  >
                    Lab Details
                  </Link>
                  <Link
                    href={`/student/player/${exp._id}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#2E8B68] px-3 text-xs font-medium text-white hover:bg-[#247154]"
                  >
                    <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Launch Lab
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>

          <div className="rounded-xl border border-[#E1EAE4] bg-white">
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        </div>
      )}
    </StudentShell>
  );
}
