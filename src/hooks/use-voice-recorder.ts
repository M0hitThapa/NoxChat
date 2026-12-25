"use client";

import { RECORDING_FORMATS, voiceFileName } from "@/lib/voice";
import { useEffect, useRef, useState } from "react";

const MAX_SECONDS = 5 * 60;

export function useVoiceRecorder(onRecorded: (file: File) => void) {
  const [status, setStatus] = useState<"idle" | "starting" | "recording">("idle");
  const [seconds, setSeconds] = useState(0);
  // The live microphone, for showing its level
  const [stream, setStream] = useState<MediaStream>();
  const [error, setError] = useState<string>();
  // Ends the current recording, keeping it or not
  const stopRef = useRef<((keep: boolean) => void) | null>(null);
  // Changes on cancel and unmount, so a late permission answer is ignored
  const attemptRef = useRef(0);

  useEffect(
    () => () => {
      attemptRef.current++;
      stopRef.current?.(false);
    },
    [],
  );

  const start = async () => {
    if (status !== "idle") return;
    setError(undefined);

    // mediaDevices is missing on pages served without HTTPS
    if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") {
      setError("Voice messages aren't supported here");
      return;
    }

    setStatus("starting");
    const attempt = ++attemptRef.current;
    let mic: MediaStream | undefined;
    const release = () => mic?.getTracks().forEach((track) => track.stop());

    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (attempt !== attemptRef.current) return release();

      const mimeType = RECORDING_FORMATS.find((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      if (!mimeType) throw new DOMException("", "NotSupportedError");

      const recorder = new MediaRecorder(mic, {
        mimeType,
        audioBitsPerSecond: 48_000,
      });
      const chunks: Blob[] = [];
      const startedAt = Date.now();
      const elapsed = () => Math.round((Date.now() - startedAt) / 1000);
      let keep = false;

      const stop = (send: boolean) => {
        keep = send;
        clearInterval(timer);
        stopRef.current = null;
        if (recorder.state !== "inactive") recorder.stop();
        release();
        setStatus("idle");
      };
      const timer = setInterval(() => {
        setSeconds(elapsed());
        if (elapsed() >= MAX_SECONDS) stop(true);
      }, 250);

      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = () => {
        // Also reached if the microphone is lost, which keeps nothing
        if (stopRef.current === stop) stop(false);
        if (!keep) return;
        const type = mimeType.split(";")[0];
        const name = voiceFileName(Math.max(1, elapsed()), type);
        onRecorded(new File(chunks, name, { type }));
      };

      recorder.start();
      stopRef.current = stop;
      setSeconds(0);
      setStream(mic);
      setStatus("recording");
    } catch (cause) {
      release();
      if (attempt !== attemptRef.current) return;
      setStatus("idle");
      setError(
        cause instanceof DOMException && cause.name === "NotAllowedError"
          ? "Microphone access is blocked. Allow it in your browser settings."
          : "Could not start recording",
      );
    }
  };

  return {
    status,
    seconds,
    stream,
    error,
    start,
    send: () => stopRef.current?.(true),
    cancel: () => {
      attemptRef.current++;
      stopRef.current?.(false);
      setStatus("idle");
    },
  };
}
