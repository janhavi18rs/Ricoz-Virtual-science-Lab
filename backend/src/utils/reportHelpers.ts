import mongoose from 'mongoose';
import { SubmissionStatus } from '../models/submission.model';

export const COMPLETED_SUBMISSION_STATUSES: SubmissionStatus[] = [
  'submitted',
  'completed',
  'reviewed',
  'graded',
];

export const REVIEWED_SUBMISSION_STATUSES: SubmissionStatus[] = ['reviewed', 'graded'];

export function buildDateRangeFilter(options: {
  startDate?: string;
  endDate?: string;
  days?: number;
}): { $gte?: Date; $lte?: Date } | null {
  const { startDate, endDate, days } = options;
  const range: { $gte?: Date; $lte?: Date } = {};

  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) {
      range.$gte = start;
    }
  } else if (typeof days === 'number' && days > 0) {
    range.$gte = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  }

  if (endDate) {
    const end = new Date(endDate);
    if (!Number.isNaN(end.getTime())) {
      // Include full calendar day when caller passes YYYY-MM-DD
      if (endDate.length === 10) {
        end.setUTCHours(23, 59, 59, 999);
      }
      range.$lte = end;
    }
  }

  if (!range.$gte && !range.$lte) {
    return null;
  }

  return range;
}

export function toObjectIdIfValid(id?: string): mongoose.Types.ObjectId | null {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) return null;
  return new mongoose.Types.ObjectId(id);
}

/**
 * Escapes a single CSV value per RFC 4180 and guards against spreadsheet formula injection.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeCsv(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): string {
  const lines = [
    headers.map((h) => escapeCsvCell(h)).join(','),
    ...rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')),
  ];
  return `${lines.join('\r\n')}\r\n`;
}
