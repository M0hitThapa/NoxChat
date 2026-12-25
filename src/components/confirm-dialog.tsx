"use client";

import { useEffect, useId, useRef } from "react";

/** Modal asking to confirm an action that cannot be undone. Open while mounted. */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  pendingLabel,
  pending,
  error,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  pending: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    // Traps focus and, on close, gives it back to where it was
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      // Escape
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onCancel();
      }}
      // The browser can close it anyway after repeated Escapes
      onClose={(e) => {
        if (!e.currentTarget.open) onCancel();
      }}
      // A click on the dialog itself, not its content, is on the backdrop
      onClick={(e) => {
        if (e.target === e.currentTarget && !pending) onCancel();
      }}
      className="window m-auto w-[calc(100%-2rem)] max-w-sm backdrop:bg-black/50"
    >
      <div className="p-5">
        <h2 id={titleId} className="font-serif text-lg font-semibold italic">
          {title}
        </h2>
        <p id={descriptionId} className="mt-2 text-sm text-stone-700">
          {description}
        </p>

        {error && (
          <p role="alert" className="mt-3 text-xs font-semibold text-berry">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            disabled={pending}
            onClick={onCancel}
            className="sticker bg-paper px-4 py-1.5 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onConfirm}
            className="sticker bg-blush px-4 py-1.5 text-sm"
          >
            {pending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
