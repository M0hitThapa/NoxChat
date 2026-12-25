// HEIC and AVIF images share MP4's container, so tell them apart by brand.
const IMAGE_BRANDS = [
  "heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1", "avif", "avis",
];

/**
 * Whether the bytes are the container that the declared audio type promises.
 * MP4 and WebM look the same with or without pictures, so this cannot tell
 * whether a video was declared as audio.
 */
export function isDeclaredAudio(head: Uint8Array, type: string) {
  const text = (from: number, to: number) =>
    String.fromCharCode(...head.subarray(from, to));

  if (type === "audio/mp4") return text(4, 8) === "ftyp";
  if (type === "audio/webm") return text(0, 4) === "\x1a\x45\xdf\xa3";
  return false;
}

/** Whether a file's first bytes are those of a video, whatever its name says. */
export function isVideo(head: Uint8Array) {
  const text = (from: number, to: number) =>
    String.fromCharCode(...head.subarray(from, to));

  if (text(4, 8) === "ftyp") return !IMAGE_BRANDS.includes(text(8, 12));

  return (
    text(0, 4) === "\x1a\x45\xdf\xa3" || // WebM, MKV
    text(0, 4) === "OggS" ||
    text(0, 4) === "\x00\x00\x01\xba" || // MPEG
    text(0, 4) === "\x00\x00\x01\xb3" ||
    (text(0, 4) === "RIFF" && text(8, 12) === "AVI ")
  );
}
