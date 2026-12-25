"use client";

import type { Message } from "@/lib/realtime";
import { IconDownload, IconFileText } from "@tabler/icons-react";
import { formatBytes } from "@upstash/blob/react";
import { useState } from "react";

// Image types every current browser can display
const PREVIEWABLE = ["image/png", "image/jpeg", "image/gif", "image/webp"];

export function Attachment({
  roomId,
  attachment,
  own,
}: {
  roomId: string;
  attachment: NonNullable<Message["attachment"]>;
  own?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const { id, name, type, size } = attachment;
  const url = `/api/messages/file/${encodeURIComponent(id)}?roomId=${encodeURIComponent(roomId)}`;

  if (PREVIEWABLE.includes(type) && !failed) {
    return (
      <a href={url} target="_blank" rel="noreferrer" title={name} className="block w-fit max-w-full">
        {/* eslint-disable-next-line @next/next/no-img-element -- private, short-lived URL */}
        <img
          src={url}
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
