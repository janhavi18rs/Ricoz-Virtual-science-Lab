import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export type StatusTone = 'healthy' | 'warning' | 'error' | 'neutral';

interface StatusBadgeProps {
  tone: StatusTone;
  label: string;
  className?: string;
}

const TONE_STYLES: Record<StatusTone, string> = {
  healthy: 'border-[#CAE2D5] bg-[#EAF5F0] text-[#1F644A]',
  warning: 'border-[#F3D9C3] bg-[#FDF2EA] text-[#965222]',
  error: 'border-[#F4CFD5] bg-[#FDF0F2] text-[#A23548]',
  neutral: 'border-[#DDE6E0] bg-[#F3F7F5] text-[#4E6073]',
};

const TONE_ICONS: Record<StatusTone, typeof CheckCircle2> = {
  healthy: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  neutral: Clock,
};

export function StatusBadge({ tone, label, className }: StatusBadgeProps) {
  const Icon = TONE_ICONS[tone];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        TONE_STYLES[tone],
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
