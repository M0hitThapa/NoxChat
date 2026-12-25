import "server-only";
import { bucket } from "./blob";
import { redis } from "./redis";

export type RoomFile = {
  path: string;
  name: string;
  type: string;
  size: number;
};

// Sorted set of rooms that may hold files, scored by when the room ends (ms).
const EXPIRY_KEY = "rooms:files";

// A signed upload URL can outlive its room by up to 10 minutes, so a room is
// swept until this long after it ended, in case a late upload still lands.
const LATE_UPLOAD_MS = 15 * 60 * 1000;

// Clients round the countdown to seconds and may ask slightly early.
const CLOCK_SLACK_MS = 2000;

const prefixOf = (roomId: string) => `rooms/${roomId}/`;

export const filesKey = (roomId: string) => `files:${roomId}`;

export const newFilePath = (roomId: string, id: string) =>
  `${prefixOf(roomId)}${id}`;

export async function trackRoomFiles(roomId: string, endsAt: number) {
  await redis.zadd(EXPIRY_KEY, { score: endsAt, member: roomId });
}

/** Deletes a destroyed room's files. A failure is retried by the next sweep. */
export async function deleteRoomFiles(roomId: string) {
  // xx: only rooms that ever started an upload are tracked
  await redis.zadd(EXPIRY_KEY, { xx: true }, { score: Date.now(), member: roomId });
  await redis.del(filesKey(roomId));
  try {
    await bucket.del({ prefix: prefixOf(roomId) });
  } catch (error) {
    console.error("[room-files] delete failed, will retry", error);
  }
}

/** Deletes the files of every room that has ended. */
export async function sweepExpiredRoomFiles() {
  const now = Date.now();
  const ended = await redis.zrange<string[]>(
    EXPIRY_KEY,
    0,
    now + CLOCK_SLACK_MS,
    { byScore: true, offset: 0, count: 50, withScores: true },
  );

  const sweepRoom = async (roomId: string, endedAt: number) => {
    try {
      await bucket.del({ prefix: prefixOf(roomId) });
      if (endedAt < now - LATE_UPLOAD_MS) await redis.zrem(EXPIRY_KEY, roomId);
    } catch (error) {
      console.error("[room-files] sweep failed, will retry", error);
    }
  };

  const sweeps: Promise<void>[] = [];
  for (let i = 0; i < ended.length; i += 2) {
    sweeps.push(sweepRoom(String(ended[i]), Number(ended[i + 1])));
  }
  await Promise.all(sweeps);
}
