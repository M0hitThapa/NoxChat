"use client";

import { formatDuration, voiceDuration } from "@/lib/voice";
import {
  IconDownload,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
} from "@tabler/icons-react";
import { useRef, useState } from "react";

const BARS = 45;

// Decoration, not the real loudness: the same message always gets the same shape
function barHeights(seed: string) {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return Array.from({ length: BARS }, (_, index) => {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const random = ((hash >>> 16) % 101) / 100;
    // Clusters of tall lines with near dots between them, like speech
    const swell = Math.abs(Math.sin(index / 4 + (seed.charCodeAt(0) % 7)));
    return Math.round(8 + 92 * swell * (0.3 + 0.7 * random));
  });
}

export function VoicePlayer({
  id,
  name,
  src,
  downloadUrl,
  own,
}: {
  id: string;
  name: string;
  src: string;
  downloadUrl: string;
  own?: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [loadedDuration, setLoadedDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  const duration = voiceDuration(name) ?? loadedDuration;
  const progress = duration ? Math.min(1, time / duration) : 0;

  const toggle = async () => {
    const audio = audioRef.current!;
    if (!audio.paused) return audio.pause();

    // Loading again gets a new file link, as the old one expires
    if (audio.error) {
      audio.load();
      audio.currentTime = time;
    }
    setFailed(false);
    // One voice message at a time
    document.querySelectorAll("audio").forEach((other) => other.pause());
    try {
      await audio.play();
    } catch (error) {
      // Pausing before playback starts also rejects
      if ((error as DOMException).name !== "AbortError") setFailed(true);
    }
  };

  return (
    <div
      className={`flex w-72 max-w-full items-center gap-2 rounded-xl border-2 border-black py-2 pr-2 pl-2.5 ${
        own ? "rounded-br-none bg-sun" : "rounded-tl-none bg-paper"
      }`}
    >
      <audio
        ref={audioRef}
        preload="metadata"
        src={src}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onDurationChange={(e) => {
          const { duration } = e.currentTarget;
          if (Number.isFinite(duration)) setLoadedDuration(duration);
        }}
        onEnded={(e) => {
          e.currentTarget.currentTime = 0;
          setTime(0);
        }}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />

      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause voice message" : "Play voice message"}
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-black bg-blush hover:brightness-95"
      >
        {playing ? (
          <IconPlayerPauseFilled className="size-4" />
        ) : (
          <IconPlayerPlayFilled className="size-4" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="relative flex h-8 items-center justify-between rounded-md has-focus-visible:outline-2 has-focus-visible:outline-black">
          {barHeights(id).map((height, index) => (
            <span
              key={index}
              aria-hidden
              style={{ height: `${height}%` }}
              className={`w-0.5 rounded-full ${
                index < progress * BARS ? "bg-black" : "bg-black/25"
              }`}
            />
          ))}
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.1}
            value={Math.min(time, duration || 1)}
            disabled={!duration}
            onChange={(e) => {
              const next = Number(e.target.value);
              audioRef.current!.currentTime = next;
              setTime(next);
            }}
            aria-label="Seek"
            aria-valuetext={`${formatDuration(Math.floor(time))} of ${formatDuration(Math.round(duration))}`}
            className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default"
          />
        </div>
        <span className="block text-xs font-medium tabular-nums">
          {failed ? (
            <span role="alert" className="text-berry">
              Couldn&apos;t play. Try again.
            </span>
          ) : (
            formatDuration(
              playing || time > 0 ? Math.floor(time) : Math.round(duration),
            )
          )}
        </span>
      </div>

      <a
        href={downloadUrl}
        aria-label="Download voice message"
        title="Download"
        className="flex size-7 shrink-0 items-center justify-center self-start rounded-full hover:bg-black/10"
      >
        <IconDownload className="size-4" />
      </a>
    </div>
  );
}
