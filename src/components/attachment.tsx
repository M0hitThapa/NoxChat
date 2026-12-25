"use client";

import { VoicePlayer } from "@/components/voice-player";
import type { Message } from "@/lib/realtime";
import { formatDuration, VOICE_TYPES, voiceDuration } from "@/lib/voice";
import { IconDownload, IconFileText, IconX } from "@tabler/icons-react";
import { formatBytes } from "@upstash/blob/react";
import { useCallback, useState } from "react";

// Image types every current browser can display
const PREVIEWABLE = ["image/png", "image/jpeg", "image/gif", "image/webp"];

// Hidden until loaded: an empty image's border shows as a thick vertical line
const imageClass = (loaded: boolean) =>
  `h-52 max-w-full rounded-xl border-2 border-black object-cover ${
    loaded ? "" : "invisible"
  }`;

export function Attachment({
  roomId,
  attachment,
  own,
  localUrl,
}: {
  roomId: string;
  attachment: NonNullable<Message["attachment"]>;
  own?: boolean;
  /** The sender's own copy of an image or recording, used without downloading it */
  localUrl?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { id, name, type, size } = attachment;
  const url = `/api/messages/file/${encodeURIComponent(id)}?roomId=${encodeURIComponent(roomId)}`;

  if (PREVIEWABLE.includes(type) && !failed) {
    return (
      <div className="relative w-fit max-w-full">
        <a href={url} target="_blank" rel="noreferrer" title={name} className="block">
          {/* eslint-disable-next-line @next/next/no-img-element -- private, short-lived URL */}
          <img
            src={localUrl ?? url}
            alt={name}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={imageClass(loaded)}
          />
        </a>
        {loaded && (
          <a
            href={`${url}&download=1`}
            aria-label={`Download ${name}`}
            title="Download"
            className="absolute right-2 bottom-2 flex size-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black"
          >
            <IconDownload className="size-4" />
          </a>
        )}
      </div>
    );
  }

  if (VOICE_TYPES.includes(type)) {
    return (
      <VoicePlayer
        id={id}
        name={name}
        src={localUrl ?? url}
        downloadUrl={`${url}&download=1`}
        own={own}
      />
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

/** Spinning ring around a cancel button. */
function Loader({
  name,
  onCancel,
  className,
}: {
  name: string;
  /** Missing once it is too late to cancel */
  onCancel?: () => void;
  className: string;
}) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full ${className}`}>
      <span
        role="status"
        aria-label={`Sending ${name}`}
        className="absolute inset-0.5 animate-spin rounded-full border-2 border-current/25 border-t-current"
      />
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          aria-label={`Cancel sending ${name}`}
          title="Cancel"
          className="relative flex size-full cursor-pointer items-center justify-center rounded-full"
        >
          <IconX className="size-1/2" />
        </button>
      )}
    </span>
  );
}

/** A file of yours that the server has not confirmed. */
export function PendingAttachment({
  file,
  loading,
  onCancel,
}: {
  file: File;
  loading: boolean;
  onCancel?: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const showImage = useCallback(
    (img: HTMLImageElement) => {
      const url = URL.createObjectURL(file);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );

  const duration = VOICE_TYPES.includes(file.type) ? voiceDuration(file.name) : null;

  return PREVIEWABLE.includes(file.type) ? (
    <div className="relative w-fit max-w-full">
      {/* eslint-disable-next-line @next/next/no-img-element -- local file */}
      <img
        ref={showImage}
        alt={file.name}
        onLoad={() => setLoaded(true)}
        className={imageClass(loaded)}
      />
      {loading && loaded && (
        <Loader
          name={file.name}
          onCancel={onCancel}
          className="absolute inset-0 m-auto size-11 bg-black/60 text-white"
        />
      )}
    </div>
  ) : (
    <div className="flex w-fit max-w-full items-center gap-3 rounded-xl rounded-br-none border-2 border-black bg-sun px-3 py-2 text-sm font-medium">
      {loading ? (
        <Loader name={file.name} onCancel={onCancel} className="relative size-6" />
      ) : (
        <IconFileText className="size-6 shrink-0" />
      )}
      <span className="min-w-0">
        <span className="block truncate">
          {duration === null ? file.name : "Voice message"}
        </span>
        <span className="block text-xs opacity-70">
          {duration === null ? formatBytes(file.size) : formatDuration(duration)}
        </span>
      </span>
      {/* Keeps the width the same once the download icon appears */}
      <span aria-hidden className="size-4 shrink-0" />
    </div>
  );
}
