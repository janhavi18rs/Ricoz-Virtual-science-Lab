'use client';

import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = true,
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <span
            className={
              destructive
                ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FDF0F2] text-[#B84154]'
                : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FDF2EA] text-[#C4733B]'
            }
          >
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-sm leading-relaxed text-[#4E6073]">{description}</p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#EDF3EF] pt-3">
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            size="sm"
            loading={loading}
            onClick={() => void onConfirm()}
            className={
              destructive
                ? 'bg-[#C44558] text-white hover:bg-[#A93648] focus-visible:outline-[#C44558]'
                : undefined
            }
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
