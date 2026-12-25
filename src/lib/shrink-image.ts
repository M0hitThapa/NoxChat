const MAX_SIDE = 1920;
const MIN_BYTES = 300 * 1024;

/**
 * Scales a large photo down so it uploads and loads faster. Returns the original
 * if that would not help. GIF and WebP are left alone as they may be animated.
 */
export async function shrinkImage(file: File): Promise<File> {
  if (file.size < MIN_BYTES || !/^image\/(jpeg|png)$/.test(file.type)) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    // PNG may be transparent, which JPEG cannot keep
    const type = file.type === "image/png" ? "image/webp" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, 0.85),
    );
    if (!blob || blob.size >= file.size) return file;

    // Not every browser can write WebP, so name the file after what came out
    const extension = blob.type.split("/")[1].replace("jpeg", "jpg");
    const name = `${file.name.replace(/\.[^.]*$/, "")}.${extension}`;
    return new File([blob], name, { type: blob.type });
  } catch {
    return file;
  }
}
