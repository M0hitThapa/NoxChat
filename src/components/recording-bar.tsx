"use client";

import { formatDuration } from "@/lib/voice";
import { IconArrowUp, IconTrash } from "@tabler/icons-react";
import { useCallback } from "react";

// Width of a line and the room it takes, in CSS pixels
const LINE = 2;
const SLOT = 4;

/** Scrolls the microphone's loudness across a canvas. */
function LevelMeter({ stream }: { stream: MediaStream }) {
  const draw = useCallback(
    (canvas: HTMLCanvasElement) => {
      const audio = new AudioContext();
      const analyser = audio.createAnalyser();
      analyser.fftSize = 512;
      audio.createMediaStreamSource(stream).connect(analyser);
      audio.resume().catch(() => {});

      const samples = new Uint8Array(analyser.fftSize);
      // Drawn at the screen's own resolution, so thin lines stay sharp
      const ratio = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      const levels = new Array<number>(Math.floor(width / SLOT)).fill(0);
      const context = canvas.getContext("2d")!;
      context.scale(ratio, ratio);

      const timer = setInterval(() => {
        analyser.getByteTimeDomainData(samples);
        // Loudness around the silent midpoint, boosted so speech fills the bar
        const power = samples.reduce((sum, s) => sum + (s - 128) ** 2, 0);
        const level = Math.sqrt(power / samples.length) / 128;
        levels.push(Math.min(1, level * 4));
        levels.shift();

        context.clearRect(0, 0, width, height);
        context.fillStyle = "#000";
        levels.forEach((value, index) => {
          const line = Math.max(LINE, value * height);
          context.beginPath();
          context.roundRect(index * SLOT, (height - line) / 2, LINE, line, LINE / 2);
          context.fill();
        });
      }, 80);

      return () => {
        clearInterval(timer);
        audio.close().catch(() => {});
      };
    },
    [stream],
  );

  return (
    <canvas ref={draw} aria-hidden className="h-8 w-0 min-w-0 flex-1" />
  );
}

export function RecordingBar({
  stream,
  seconds,
  onCancel,
  onSend,
}: {
  stream: MediaStream;
  seconds: number;
  onCancel: () => void;
  onSend: () => void;
}) {
  return (
    <div
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      className="flex shrink-0 items-center gap-3 rounded-2xl border-2 border-black bg-paper p-2 shadow-[3px_3px_0_#111]"
    >
      <button
        type="button"
        onClick={onCancel}
        aria-label="Cancel recording"
        title="Cancel"
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-black bg-paper hover:bg-berry hover:text-white"
      >
        <IconTrash className="size-4" />
      </button>

      <span role="status" className="flex shrink-0 items-center gap-1.5">
        <span aria-hidden className="size-2.5 animate-pulse rounded-full bg-berry" />
        <span className="sr-only">Recording</span>
        <span aria-hidden className="text-sm font-semibold tabular-nums">
          {formatDuration(seconds)}
        </span>
      </span>

      <LevelMeter stream={stream} />

      <button
        type="button"
        autoFocus
        onClick={onSend}
        aria-label="Send voice message"
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-black bg-blush hover:bg-sun"
      >
        <IconArrowUp className="size-5" />
      </button>
    </div>
  );
}
