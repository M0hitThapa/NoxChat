"use client";

import { IconAlertCircle, IconFileText, IconX } from "@tabler/icons-react";
import { useCallback, useState } from "react";

/** Small preview of a file that is waiting to be sent, uploading, or refused. */
export function FilePreview({
  file,
  error,
  onRemove,
}: {
  file: File;
  error?: string;
  onRemove: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const isImage = file.type.startsWith("image/") && !failed && !error;

  const showImage = useCallback(
    (img: HTMLImageElement) => {
      const url = URL.createObjectURL(file);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );

  return (
    <li
      title={file.name}
      className={`relative h-14 shrink-0 overflow-hidden rounded-xl border-2 bg-paper ${
        error ? "border-berry" : "border-black"
      }`}
    >
      {isImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- local file
        <img
          ref={showImage}
          alt={file.name}
          onError={() => setFailed(true)}
          className="size-14 object-cover"
        />
      ) : (
        <div className="flex h-full max-w-64 items-center gap-2 pr-8 pl-3 text-xs">
          {error ? (
            <IconAlertCircle className="size-5 shrink-0 text-berry" />
          ) : (
            <IconFileText className="size-5 shrink-0 text-stone-500" />
          )}
          {error ? (
            <span role="alert" className="line-clamp-2 text-berry">
              {error}
            </span>
          ) : (
            <span className="truncate">{file.name}</span>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onRemove}
        aria-label={error ? "Dismiss" : `Remove ${file.name}`}
        className="absolute top-1 right-1 flex size-4 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black"
      >
        <IconX className="size-3" />
      </button>
    </li>
  );
}
