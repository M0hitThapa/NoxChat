import "server-only";
import { BlobError, uploadHandler } from "@upstash/blob";
import { nanoid } from "nanoid";
import { cookies } from "next/headers";
import { bucket } from "./blob";
import { isDeclaredAudio, isVideo } from "./is-video";
import { type Message, realtime } from "./realtime";
import { redis } from "./redis";
import {
  filesKey,
  newFilePath,
  type RoomFile,
  trackRoomFiles,
} from "./room-files";
import { VOICE_TYPES } from "./voice";

const DOCUMENT_TYPES = [
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
];

async function readHead(path: string) {
  const { url } = await bucket.signedReadUrl(path, { expiresIn: "1m" });
  const res = await fetch(url, {
    headers: { range: "bytes=0-11" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new BlobError("not_ready");
  return new Uint8Array(await res.arrayBuffer());
}

export const uploads = uploadHandler({
  bucket,
  constraints: {
    maxSize: "10mb",
    contentTypes: ["image/*", ...VOICE_TYPES, ...DOCUMENT_TYPES],
  },

  // Runs on every request: only the room's members may upload to it.
  context: async (request: Request) => {
    const roomId = new URL(request.url).searchParams.get("roomId");
    const sender = request.headers.get("x-sender");
    const token = (await cookies()).get("x-auth-token")?.value;

    if (!roomId || !token || !sender || sender.length > 100) {
      throw new BlobError("unauthorized");
    }

    const connected = await redis.hget<string[]>(`meta:${roomId}`, "connected");
    if (!connected?.includes(token)) throw new BlobError("unauthorized");

    return { roomId, sender, token };
  },

  onBeforeUpload: async ({ ctx }) => {
    const remaining = await redis.pttl(`meta:${ctx.roomId}`);
    if (remaining <= 0) throw new BlobError("not_found");

    // Tracked before the upload is signed, so no file can escape cleanup.
    await trackRoomFiles(ctx.roomId, Date.now() + remaining);

    return {
      path: newFilePath(ctx.roomId, nanoid()),
      cache: "no-store",
      state: ctx,
    };
  },

  // Throwing here deletes the stored file.
  onUploadComplete: async ({ uploadId, path, file, size, contentType, ctx, state }) => {
    const { roomId, sender, token } = state;
    if (ctx.roomId !== roomId) throw new BlobError("forbidden");

    const remaining = await redis.ttl(`meta:${roomId}`);
    if (remaining <= 0) throw new BlobError("not_found");

    // The upload check trusts the browser and lets renamed videos through.
    const head = await readHead(path);
    if (isVideo(head) && !isDeclaredAudio(head, contentType)) {
      throw new BlobError("content_type_not_allowed", {
        message: `${file.name} is a video, which can't be shared`,
      });
    }

    const name = file.name.slice(0, 255);
    const record: RoomFile = { path, name, type: contentType, size };

    // The browser may retry this request, so only the first one posts a message.
    const isNew = await redis.hsetnx(filesKey(roomId), uploadId, record);
    if (!isNew) return;

    const message: Message = {
      id: nanoid(),
      sender,
      text: "",
      timeStamp: Date.now(),
      roomId,
      attachment: { id: uploadId, name, type: contentType, size },
    };

    try {
      await redis
        .multi()
        .rpush(`messages:${roomId}`, { ...message, token })
        .expire(`messages:${roomId}`, remaining)
        .expire(filesKey(roomId), remaining)
        .exec();
    } catch (error) {
      await redis.hdel(filesKey(roomId), uploadId);
      throw error;
    }

    // The message is saved, so a failed notification must not delete the file.
    try {
      await realtime.channel(roomId).emit("chat.message", message);
      await redis.expire(roomId, remaining);
    } catch (error) {
      console.error("[uploads] could not notify room", error);
    }

    // Lets the sender show the message without downloading the list again
    return { message };
  },
});
