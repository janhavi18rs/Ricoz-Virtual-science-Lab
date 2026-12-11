'use client';

import { Download, RotateCcw } from 'lucide-react';
import React from 'react';
import { Button } from '@/components/ui/Button';
import { ClassSubject, LabSubject } from '@/types/api';

export interface TrendPoint {
  date: string;
  totalRuns: number;
  completedRuns: number;
}

export function CompletionTrendChart({
  data,
  emptyLabel = 'No activity recorded for the selected filters.',
}: {
  data: TrendPoint[];
  emptyLabel?: string;
}) {
  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-[#E1EAE4] bg-[#F8FBF9] p-5 text-center text-xs text-[#6E7F91]">
        {emptyLabel}
      </div>
    );
  }

  const maxRuns = Math.max(1, ...data.map((d) => d.totalRuns));
  const slice = data.slice(-14);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-4 text-[11px] text-[#6E7F91]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-[#A7C4DF] bg-[#CFE0F0]" />
          Total Runs
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#2E8B68]" />
          Completed / Submitted
        </span>
      </div>
      <div className="space-y-2">
        {slice.map((day) => {
          const totalPct = Math.max(4, Math.round((day.totalRuns / maxRuns) * 100));
          const completedPct =
            day.totalRuns > 0 ? Math.round((day.completedRuns / maxRuns) * 100) : 0;
          return (
            <div key={day.date} className="space-y-0.5 text-xs">
              <div className="flex items-center justify-between text-[#4E6073]">
                <span className="font-mono text-[11px]">{day.date}</span>
                <span>
                  {day.completedRuns}/{day.totalRuns} completed
                </span>
              </div>
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#EDF3EF]">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-[#CFE0F0]"
                  style={{ width: `${totalPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-[#2E8B68]"
                  style={{ width: `${completedPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ScoreTrendChart({
  data,
}: {
  data: Array<{
    submissionId: string;
    date: string;
    experimentTitle: string;
    subject: LabSubject;
    score: number;
    maxScore: number;
  }>;
}) {
  if (data.length === 0) {
    return (
      <div className="rounded-lg bg-slate-50 p-5 text-center text-xs text-slate-500">
        No graded assessments yet. Scores will appear here once a teacher reviews your reports.
      </div>
    );
  }

  const width = 460;
  const height = 180;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const pctPoints = data.map((d) => ({
    ...d,
    pct: d.maxScore > 0 ? Math.min(100, Math.round((d.score / d.maxScore) * 100)) : d.score,
  }));

  const xPos = (i: number) =>
    pctPoints.length === 1 ? padL + plotW / 2 : padL + (i / (pctPoints.length - 1)) * plotW;
  const yPos = (pct: number) => padT + plotH - (pct / 100) * plotH;

  const pathD = pctPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yPos(pt.pct).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Assessment score trend">
        {[0, 50, 100].map((tick) => {
          const y = yPos(tick);
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#e2e8f0" strokeWidth="1" />
              <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="#64748b" fontFamily="monospace">
                {tick}%
              </text>
            </g>
          );
        })}

        {pctPoints.length > 1 && (
          <path d={pathD} fill="none" stroke="#2E8B68" strokeWidth="2.5" strokeLinejoin="round" />
        )}

        {pctPoints.map((pt, i) => (
          <g key={pt.submissionId}>
            <circle cx={xPos(i)} cy={yPos(pt.pct)} r="4.5" fill="#2E8B68" stroke="#fff" strokeWidth="1.5" />
            <text
              x={xPos(i)}
              y={yPos(pt.pct) - 8}
              textAnchor="middle"
              fontSize="9"
              fontWeight="bold"
              fill="#0f172a"
              fontFamily="monospace"
            >
              {pt.pct}%
            </text>
          </g>
        ))}

        {pctPoints.length > 0 && (
          <>
            <text x={padL} y={height - 6} fontSize="9.5" fill="#64748b" fontFamily="monospace">
              {pctPoints[0].date}
            </text>
            {pctPoints.length > 1 && (
              <text
                x={width - padR}
                y={height - 6}
                textAnchor="end"
                fontSize="9.5"
                fill="#64748b"
                fontFamily="monospace"
              >
                {pctPoints[pctPoints.length - 1].date}
              </text>
            )}
          </>
        )}
      </svg>
    </div>
  );
}

export function SubjectPerformanceBars({
  items,
}: {
  items: Array<{
    subject: LabSubject;
    totalRuns: number;
    completedRuns: number;
    avgScore?: number | null;
  }>;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-[#E1EAE4] bg-[#F8FBF9] p-5 text-center text-xs text-[#6E7F91]">
        No subject metrics recorded for the selected filters.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((row) => {
        const rate = row.totalRuns > 0 ? Math.round((row.completedRuns / row.totalRuns) * 100) : 0;
        const barColor =
          row.subject === 'physics'
            ? 'bg-[#555288]'
            : row.subject === 'chemistry'
              ? 'bg-[#3D759B]'
              : 'bg-[#2E8B68]';
        return (
          <div key={row.subject} className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold capitalize text-[#1B2838]">{row.subject}</span>
              <span className="text-[#4E6073]">
                {row.completedRuns}/{row.totalRuns} completed ({rate}%)
                {row.avgScore !== null && row.avgScore !== undefined
                  ? ` · Avg Score: ${row.avgScore}%`
                  : ''}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EDF3EF]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                style={{ width: `${rate}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export interface ReportFilterValues {
  classId: string;
  subject: LabSubject | '';
  startDate: string;
  endDate: string;
  schoolId?: string;
}

export function ReportFilterBar({
  filters,
  onChange,
  onReset,
  classes,
  schools,
  onExport,
  exporting = false,
  exportDisabledReason,
}: {
  filters: ReportFilterValues;
  onChange: (next: ReportFilterValues) => void;
  onReset: () => void;
  classes?: Array<{ _id: string; name: string; subject?: ClassSubject }>;
  schools?: Array<{ schoolId: string; name: string; code?: string }>;
  onExport?: () => void;
  exporting?: boolean;
  exportDisabledReason?: string;
}) {
  return (
    <div className="space-y-2 rounded-2xl border border-[#E1EAE4] bg-white p-4 shadow-[0_4px_20px_-6px_rgba(22,42,35,0.05)]">
      <div className="flex flex-wrap items-end gap-3">
        {classes && (
          <div className="min-w-[160px] flex-1 space-y-1">
            <label htmlFor="rf-class" className="block text-[11px] font-semibold uppercase text-[#6E7F91]">
              Class
            </label>
            <select
              id="rf-class"
              value={filters.classId}
              onChange={(e) => onChange({ ...filters, classId: e.target.value })}
              className="vsl-input h-9 w-full px-2.5 text-sm"
            >
              <option value="">All Classes</option>
              {classes.map((cls) => (
                <option key={cls._id} value={cls._id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {schools && (
          <div className="min-w-[170px] flex-1 space-y-1">
            <label htmlFor="rf-school" className="block text-[11px] font-semibold uppercase text-[#6E7F91]">
              School
            </label>
            <select
              id="rf-school"
              value={filters.schoolId ?? ''}
              onChange={(e) => onChange({ ...filters, schoolId: e.target.value })}
              className="vsl-input h-9 w-full px-2.5 text-sm"
            >
              <option value="">All Schools</option>
              {schools.map((sc) => (
                <option key={sc.schoolId} value={sc.schoolId}>
                  {sc.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="min-w-[140px] flex-1 space-y-1">
          <label htmlFor="rf-subject" className="block text-[11px] font-semibold uppercase text-[#6E7F91]">
            Subject
          </label>
          <select
            id="rf-subject"
            value={filters.subject}
            onChange={(e) => onChange({ ...filters, subject: e.target.value as LabSubject | '' })}
            className="vsl-input h-9 w-full px-2.5 text-sm"
          >
            <option value="">All Subjects</option>
            <option value="physics">Physics</option>
            <option value="chemistry">Chemistry</option>
            <option value="biology">Biology</option>
          </select>
        </div>

        <div className="min-w-[140px] flex-1 space-y-1">
          <label htmlFor="rf-start" className="block text-[11px] font-semibold uppercase text-[#6E7F91]">
            From Date
          </label>
          <input
            id="rf-start"
            type="date"
            value={filters.startDate}
            onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
            className="vsl-input h-9 w-full px-2.5 text-sm"
          />
        </div>

        <div className="min-w-[140px] flex-1 space-y-1">
          <label htmlFor="rf-end" className="block text-[11px] font-semibold uppercase text-[#6E7F91]">
            To Date
          </label>
          <input
            id="rf-end"
            type="date"
            value={filters.endDate}
            onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
            className="vsl-input h-9 w-full px-2.5 text-sm"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={onReset} className="h-9">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>
          {onExport && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              loading={exporting}
              disabled={Boolean(exportDisabledReason)}
              title={exportDisabledReason}
              onClick={onExport}
              className="h-9"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </Button>
          )}
        </div>
      </div>
      {exportDisabledReason && (
        <p className="text-[11px] text-[#965222]">{exportDisabledReason}</p>
      )}
    </div>
  );
}
