'use client';

import { CheckCircle2, FileCheck2, Search, XCircle } from 'lucide-react';
import * as React from 'react';
import { PlatformAdminShell } from '@/components/layout/PlatformAdminShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  fetchExperiments,
  reviewExperimentContent,
  updateExperiment,
  updateExperimentStatus,
} from '@/services/platformAdmin.service';
import {
  ExperimentRecord,
  ExperimentReviewStatus,
  LabSubject,
  PaginationMeta,
} from '@/types/api';

function reviewTone(status: ExperimentReviewStatus): StatusTone {
  if (status === 'approved') return 'healthy';
  if (status === 'changes_requested') return 'error';
  return 'warning';
}

function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

export default function PlatformContentReviewPage() {
  const [experiments, setExperiments] = React.useState<ExperimentRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState('');
  const [subjectFilter, setSubjectFilter] = React.useState<LabSubject | ''>('');
  const [reviewFilter, setReviewFilter] = React.useState<ExperimentReviewStatus | ''>('');
  const [page, setPage] = React.useState(1);

  const [activeExp, setActiveExp] = React.useState<ExperimentRecord | null>(null);
  const [summary, setSummary] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [objectivesText, setObjectivesText] = React.useState('');
  const [safetyText, setSafetyText] = React.useState('');
  const [reviewNotes, setReviewNotes] = React.useState('');
  const [reviewChecklist, setReviewChecklist] = React.useState({
    formulasVerified: false,
    safetyVerified: false,
    objectivesAligned: false,
  });
  const [saving, setSaving] = React.useState(false);
  const [modalError, setModalError] = React.useState<string | null>(null);

  const loadContentQueue = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchExperiments({
        search: search.trim() || undefined,
        subject: subjectFilter,
        reviewStatus: reviewFilter,
        page,
        limit: 10,
      });
      setExperiments(res.experiments);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load content queue.');
    } finally {
      setLoading(false);
    }
  }, [search, subjectFilter, reviewFilter, page]);

  React.useEffect(() => {
    void loadContentQueue();
  }, [loadContentQueue]);

  function openContentEditor(exp: ExperimentRecord) {
    setActiveExp(exp);
    setSummary(exp.summary);
    setDescription(exp.description);
    setObjectivesText(exp.learningObjectives.join('\n'));
    setSafetyText(exp.safetyInstructions.join('\n'));
    setReviewNotes(exp.reviewNotes ?? '');
    setReviewChecklist({
      formulasVerified: exp.reviewChecklist?.formulasVerified ?? false,
      safetyVerified: exp.reviewChecklist?.safetyVerified ?? false,
      objectivesAligned: exp.reviewChecklist?.objectivesAligned ?? false,
    });
    setModalError(null);
  }

  async function handleSaveContentAndDecision(decision?: ExperimentReviewStatus, publishAfter?: boolean) {
    if (!activeExp) return;
    if (
      decision === 'approved' &&
      (!reviewChecklist.formulasVerified ||
        !reviewChecklist.safetyVerified ||
        !reviewChecklist.objectivesAligned)
    ) {
      setModalError(
        'All subject-matter verification items (formulas, safety, and learning objectives) must be checked before approving.'
      );
      return;
    }

    setSaving(true);
    setModalError(null);

    try {
      await updateExperiment(activeExp._id, {
        summary: summary.trim(),
        description: description.trim(),
        learningObjectives: splitLines(objectivesText),
        safetyInstructions: splitLines(safetyText),
      });

      if (decision) {
        await reviewExperimentContent(activeExp._id, {
          reviewStatus: decision,
          reviewNotes: reviewNotes.trim(),
          reviewChecklist,
        });
      }

      if (publishAfter && decision === 'approved') {
        await updateExperimentStatus(activeExp._id, 'published');
      }

      setActiveExp(null);
      await loadContentQueue();
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : 'Failed to update content.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <PlatformAdminShell
      title="Content Management & Review"
      subtitle="Edit experiment descriptions, learning objectives, and safety instructions, and review content before publishing."
    >
      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-3">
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
              aria-label="Search experiment content"
              className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-sm"
            />
          </div>

          <select
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value as LabSubject | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Subjects</option>
            <option value="physics">Physics</option>
            <option value="chemistry">Chemistry</option>
            <option value="biology">Biology</option>
          </select>

          <select
            aria-label="Filter by review status"
            value={reviewFilter}
            onChange={(e) => {
              setReviewFilter(e.target.value as ExperimentReviewStatus | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Review States</option>
            <option value="pending_review">Pending Review</option>
            <option value="changes_requested">Changes Requested</option>
            <option value="approved">Approved</option>
          </select>
        </CardContent>
      </Card>

      {loading && experiments.length === 0 ? (
        <LoadingState label="Loading content review queue..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadContentQueue()} />
      ) : experiments.length === 0 ? (
        <EmptyState
          title="No experiments in queue"
          description="Try clearing your review filters or create an experiment first."
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {experiments.map((exp) => (
              <Card key={exp._id}>
                <CardHeader>
                  <div className="min-w-0">
                    <CardTitle className="truncate">{exp.title}</CardTitle>
                    <p className="mt-0.5 text-xs capitalize text-[#6E7F91]">
                      {exp.subject} &middot; Catalog Status: {exp.status}
                    </p>
                  </div>
                  <StatusBadge
                    tone={reviewTone(exp.reviewStatus)}
                    label={exp.reviewStatus.replace('_', ' ')}
                  />
                </CardHeader>

                <CardContent className="space-y-2.5 text-xs">
                  <p className="text-[#3B4D61]">{exp.summary}</p>
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F8FBF9] p-2.5">
                    <div>
                      <span className="font-semibold text-[#27384B]">Learning Objectives:</span>{' '}
                      {exp.learningObjectives.length}
                    </div>
                    <div>
                      <span className="font-semibold text-[#27384B]">Safety Rules:</span>{' '}
                      {exp.safetyInstructions.length}
                    </div>
                  </div>
                  {exp.reviewNotes && (
                    <p className="rounded-lg border border-[#E1EAE4] bg-[#F8FBF9] px-2.5 py-1.5 text-[#4E6073]">
                      <span className="font-medium">Review Note:</span> {exp.reviewNotes}
                    </p>
                  )}
                  <div className="pt-1">
                    <Button size="sm" variant="outline" onClick={() => openContentEditor(exp)}>
                      <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit &amp; Review Content
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="rounded-xl border border-[#E1EAE4] bg-white">
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        </div>
      )}

      <Modal
        open={Boolean(activeExp)}
        onClose={() => setActiveExp(null)}
        title={`Content Review: ${activeExp?.title ?? ''}`}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {modalError}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="c-summary" className="block text-xs font-medium text-[#3B4D61]">
              Summary
            </label>
            <input
              id="c-summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="c-desc" className="block text-xs font-medium text-[#3B4D61]">
              Experiment Description
            </label>
            <textarea
              id="c-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-[#CDDBD2] p-3 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="c-obj" className="block text-xs font-medium text-[#3B4D61]">
                Learning Objectives (one per line)
              </label>
              <textarea
                id="c-obj"
                rows={4}
                value={objectivesText}
                onChange={(e) => setObjectivesText(e.target.value)}
                className="w-full rounded-lg border border-[#CDDBD2] p-3 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="c-safety" className="block text-xs font-medium text-[#3B4D61]">
                Safety Instructions (one per line)
              </label>
              <textarea
                id="c-safety"
                rows={4}
                value={safetyText}
                onChange={(e) => setSafetyText(e.target.value)}
                className="w-full rounded-lg border border-[#CDDBD2] p-3 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="c-notes" className="block text-xs font-medium text-[#3B4D61]">
              Reviewer Notes
            </label>
            <input
              id="c-notes"
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Document accuracy or safety feedback..."
              className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
            />
          </div>

          <div className="space-y-2 rounded-lg border border-[#E1EAE4] bg-[#F8FBF9] p-3">
            <p className="text-xs font-semibold text-[#27384B]">
              Subject-Matter Review Checklist (Required before Publishing)
            </p>
            <label className="flex items-center gap-2 text-xs text-[#3B4D61]">
              <input
                type="checkbox"
                checked={reviewChecklist.formulasVerified}
                onChange={(e) =>
                  setReviewChecklist((c) => ({ ...c, formulasVerified: e.target.checked }))
                }
                className="h-4 w-4 rounded border-[#CDDBD2] accent-[#2E8B68]"
              />
              Scientific equations, constants, and units verified against curriculum standards
            </label>
            <label className="flex items-center gap-2 text-xs text-[#3B4D61]">
              <input
                type="checkbox"
                checked={reviewChecklist.safetyVerified}
                onChange={(e) =>
                  setReviewChecklist((c) => ({ ...c, safetyVerified: e.target.checked }))
                }
                className="h-4 w-4 rounded border-[#CDDBD2] accent-[#2E8B68]"
              />
              Laboratory safety precautions and prerequisite guidance reviewed
            </label>
            <label className="flex items-center gap-2 text-xs text-[#3B4D61]">
              <input
                type="checkbox"
                checked={reviewChecklist.objectivesAligned}
                onChange={(e) =>
                  setReviewChecklist((c) => ({ ...c, objectivesAligned: e.target.checked }))
                }
                className="h-4 w-4 rounded border-[#CDDBD2] accent-[#2E8B68]"
              />
              Learning objectives and assessment questions aligned with simulation outputs
            </label>
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-[#EDF3EF] pt-3">
            <Button
              size="sm"
              variant="outline"
              loading={saving}
              onClick={() => void handleSaveContentAndDecision()}
            >
              Save Content Only
            </Button>
            <Button
              size="sm"
              variant="outline"
              loading={saving}
              onClick={() => void handleSaveContentAndDecision('changes_requested')}
            >
              <XCircle className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
              Request Changes
            </Button>
            <Button
              size="sm"
              variant="secondary"
              loading={saving}
              onClick={() => void handleSaveContentAndDecision('approved', false)}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Approve Content
            </Button>
            <Button
              size="sm"
              variant="primary"
              loading={saving}
              onClick={() => void handleSaveContentAndDecision('approved', true)}
            >
              Approve &amp; Publish
            </Button>
          </div>
        </div>
      </Modal>
    </PlatformAdminShell>
  );
}
