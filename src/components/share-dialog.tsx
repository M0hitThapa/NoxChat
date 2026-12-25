"use client";

import { IconCheck, IconCopy, IconX } from "@tabler/icons-react";
import { useEffect, useId, useRef, useState } from "react";

/** Modal showing the room link, ready to copy. Open while mounted. */
export function ShareDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [link] = useState(() => window.location.href);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // No clipboard access: leave the link selected to copy by hand
      inputRef.current?.select();
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Escape
      onClose={(e) => {
        if (!e.currentTarget.open) onClose();
      }}
      // A click on the dialog itself, not its content, is on the backdrop
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="window m-auto w-[calc(100%-2rem)] max-w-sm backdrop:bg-black/50"
    >
      <div className="p-5">
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="font-serif text-lg font-semibold italic">
            Share this room
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-7 cursor-pointer items-center justify-center rounded-full hover:bg-black/10"
          >
            <IconX className="size-4" />
          </button>
        </div>
        <p className="mt-1 text-sm text-stone-700">
          Send this link to the person you want to chat with.
        </p>

        <div className="mt-4 flex items-center gap-2 rounded-xl border-2 border-black bg-paper py-1.5 pr-1.5 pl-3">
          <input
            ref={inputRef}
            readOnly
            value={link}
            aria-label="Room link"
            onFocus={(e) => e.target.select()}
            className="min-w-0 flex-1 truncate bg-transparent text-sm text-stone-900 focus:outline-none"
          />
          <button
            type="button"
            autoFocus
            onClick={copy}
            aria-label={copied ? "Link copied" : "Copy link"}
            title="Copy link"
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-black bg-blush hover:bg-sun"
          >
            {copied ? (
              <IconCheck className="size-4" />
            ) : (
              <IconCopy className="size-4" />
            )}
          </button>
        </div>
      </div>
    </dialog>
  );
}
