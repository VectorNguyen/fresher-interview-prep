import { useEffect, useId, useRef, type ReactNode } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Hộp thoại xác nhận dùng thẻ <dialog> gốc: có focus trap, Esc để đóng. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Quay lại',
  tone = 'primary',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // Mỗi trang có thể có nhiều hộp thoại: id tiêu đề phải duy nhất để aria-labelledby trỏ đúng.
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const confirmClass =
    tone === 'danger'
      ? 'bg-error text-on-error hover:opacity-90'
      : 'bg-primary-container text-on-primary hover:bg-primary';

  return (
    <dialog
      aria-labelledby={titleId}
      className="rounded-xl p-0 shadow-xl backdrop:bg-black/40 max-w-md w-[calc(100%-2rem)] bg-surface-container-lowest text-on-surface"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      ref={ref}
    >
      <div className="p-5 space-y-3">
        <h2 className="font-headline-sm text-headline-sm" id={titleId}>
          {title}
        </h2>
        <div className="font-body-md text-body-md text-on-surface-variant space-y-2">{children}</div>
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button
            className="px-4 py-2 rounded-lg bg-surface-container text-on-surface font-semibold hover:bg-surface-container-high disabled:opacity-60"
            disabled={busy}
            onClick={onCancel}
            type="button"
          >
            {cancelLabel}
          </button>
          <button
            className={`px-4 py-2 rounded-lg font-semibold disabled:opacity-60 ${confirmClass}`}
            disabled={busy}
            onClick={onConfirm}
            type="button"
          >
            {busy ? 'Đang xử lý...' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
