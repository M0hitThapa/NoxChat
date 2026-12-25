"use client";

import type { Message } from "@/lib/realtime";
import { IconDownload, IconFileText } from "@tabler/icons-react";
import { formatBytes } from "@upstash/blob/react";
import { useCallback, useState } from "react";

// Image types every current browser can display
const PREVIEWABLE = ["image/png", "image/jpeg", "image/gif", "image/webp"];

export function Attachment({
  roomId,
  attachment,
  own,
  localUrl,
}: {
  roomId: string;
  attachment: NonNullable<Message["attachment"]>;
  own?: boolean;
  /** The sender's own copy of an image, shown without downloading it */
  localUrl?: string;
}) {
  const [failed, setFailed] = useState(false);
  const { id, name, type, size } = attachment;
  const url = `/api/messages/file/${encodeURIComponent(id)}?roomId=${encodeURIComponent(roomId)}`;

  if (PREVIEWABLE.includes(type) && !failed) {
    return (
      <a href={url} target="_blank" rel="noreferrer" title={name} className="block w-fit max-w-full">
        {/* eslint-disable-next-line @next/next/no-img-element -- private, short-lived URL */}
        <img
          src={localUrl ?? url}
          alt={name}
          onError={() => setFailed(true)}
          className="h-52 max-w-full rounded-xl border-2 border-black object-cover"
        />
      </a>
    );
  }

  return (
    <a
      href={`${url}&download=1`}
      title={`Download ${name}`}
      className={`flex w-fit max-w-full items-center gap-3 rounded-xl border-2 border-black px-3 py-2 text-sm font-medium ${
        own
          ? "rounded-br-none bg-sun hover:brightness-95"
          : "rounded-tl-none bg-paper hover:bg-white"
      }`}
    >
      <IconFileText className="size-6 shrink-0" />
      <span className="min-w-0">
        <span className="block truncate">{name}</span>
        <span className="block text-xs opacity-70">{formatBytes(size)}</span>
      </span>
      <IconDownload className="size-4 shrink-0" />
    </a>
  );
}

/** A file of yours that is still on its way. */
export function PendingAttachment({
  file,
  percent,
  onCancel,
}: {
  file: File;
  percent: number;
  /** Missing once it is too late to cancel */
  onCancel?: () => void;
}) {
  const showImage = useCallback(
    (img: HTMLImageElement) => {
      const url = URL.createObjectURL(file);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );

  return (
    <div className="flex min-w-0 flex-col items-end">
      {PREVIEWABLE.includes(file.type) ? (
        // eslint-disable-next-line @next/next/no-img-element -- local file
        <img
          ref={showImage}
          alt={file.name}
          className="h-52 max-w-full rounded-xl border-2 border-black object-cover opacity-60"
        />
      ) : (
        <div className="flex max-w-full items-center gap-3 rounded-xl rounded-br-none border-2 border-black bg-sun px-3 py-2 text-sm font-medium opacity-60">
          <IconFileText className="size-6 shrink-0" />
          <span className="truncate">{file.name}</span>
        </div>
      )}
      <span className="text-xs text-stone-600">
        sending… {Math.round(percent)}%
        {onCancel && (
          <button type="button" onClick={onCancel} className="ml-2 cursor-pointer underline">
            Cancel
          </button>
        )}
      </span>
    </div>
  );
}
