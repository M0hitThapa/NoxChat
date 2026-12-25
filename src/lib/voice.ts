// MP4 first: every current browser can play it. WebM is for those that cannot record it.
export const RECORDING_FORMATS = [
  "audio/mp4;codecs=mp4a.40.2",
  "audio/webm;codecs=opus",
];

export const VOICE_TYPES = ["audio/mp4", "audio/webm"];

export function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, "0")}`;
}

// Recordings often report no usable length, so it travels in the file name.
export function voiceFileName(seconds: number, type: string) {
  const extension = type === "audio/mp4" ? "m4a" : "webm";
  return `voice-${Math.floor(seconds / 60)}m${seconds % 60}s.${extension}`;
}

export function voiceDuration(name: string) {
  const match = name.match(/^voice-(\d+)m(\d+)s\./);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}
