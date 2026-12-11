import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import * as React from 'react';
import { Button } from './Button';

export function LoadingState({ label = 'Loading data...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-[#E1EAE4] bg-white p-8 text-sm text-[#4E6073] shadow-[0_4px_20px_-6px_rgba(22,42,35,0.05)]"
    >
      <span
        aria-hidden="true"
        className="h-6 w-6 animate-spin rounded-full border-2 border-[#2E8B68] border-t-transparent"
      />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#CDDBD2] bg-white/85 p-8 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF5F0] text-[#2E8B68]">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </span>
      <h3 className="text-sm font-semibold text-[#1B2838]">{title}</h3>
      <p className="max-w-md text-xs text-[#6E7F91]">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#F4CFD5] bg-[#FDF0F2] p-5 text-[#7F2536] sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B84154]" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold">Failed to load data</p>
          <p className="text-xs text-[#9C3244]">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </Button>
      )}
    </div>
  );
}
