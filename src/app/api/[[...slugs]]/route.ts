import { redis } from "@/lib/redis";
import { Elysia, t } from "elysia";
import { nanoid } from "nanoid";
import { AuthMiddleware } from "./auth";
import z from "zod";
import { Message, realtime } from "@/lib/realtime";
import { after } from "next/server";
import { bucket } from "@/lib/blob";
import {
  deleteRoomFiles,
  filesKey,
  type RoomFile,
  sweepExpiredRoomFiles,
} from "@/lib/room-files";
import {
  MAX_ROOM_TTL_SECONDS,
  MIN_ROOM_TTL_SECONDS,
} from "@/lib/room-ttl";

const rooms = new Elysia({ prefix: "/room" })
  .post("/create", async ({ body }) => {
    const roomId = nanoid();

    await redis.hset(`meta:${roomId}`, {
      connected: [],
      createdAt: Date.now(),
    });

    await redis.expire(`meta:${roomId}`, body.ttl);
    after(sweepExpiredRoomFiles);
    return { roomId };
  }, {
    body: z.object({
      ttl: z.number().int().min(MIN_ROOM_TTL_SECONDS).max(MAX_ROOM_TTL_SECONDS),
    }),
  })
  .use(AuthMiddleware)
  .get(
    "/ttl",
    async ({ auth }) => {
      const ttl = await redis.ttl(`meta:${auth.roomId}`);
      return {ttl:ttl > 0 ? ttl : 0}
    },
    {
      query: z.object({
        roomId: z.string(),
      }),
    },
  ).delete(
    "/",
    async ({ auth }) => {
      await realtime.channel(auth.roomId).emit("chat.destroy", { isDestroyed: true })

      await Promise.all([
        redis.del(auth.roomId),
        redis.del(`meta:${auth.roomId}`),
        redis.del(`messages:${auth.roomId}`),
      ])
      await deleteRoomFiles(auth.roomId)
    },
    { query: z.object({ roomId: z.string() }) }
  )

const messages = new Elysia({ prefix: "/messages" })
  .use(AuthMiddleware)
  .post(
    "/",
    async ({ body, auth }) => {
      const { sender, text } = body;
      const { roomId } = auth;
      const roomExists = await redis.exists(`meta:${roomId}`);

      if (!roomExists) {
        throw new Error("Room does not exists");
      }

      const message: Message = {
        id: nanoid(),
        sender,
        text,
        timeStamp: Date.now(),
        roomId,
      };

      await redis.rpush(`messages:${roomId}`, {
        ...message,
        token: auth.token,
      });
      await realtime.channel(roomId).emit("chat.message", message);

      const remaining = await redis.ttl(`meta:${roomId}`);

      await redis.expire(`messages:${roomId}`, remaining);
      await redis.expire(`history:${roomId}`, remaining);
      await redis.expire(roomId, remaining);
    },
    {
      query: z.object({
        roomId: z.string(),
      }),
      body: z.object({
        sender: z.string().max(100),
        text: z.string().max(1000),
      }),
    },
  )
  .get(
    "/",
    async ({ auth }) => {
      const messages = await redis.lrange<Message>(
        `messages:${auth.roomId}`,
        0,
        -1,
      );

      return {
        messages: messages.map((m) => ({
          ...m,
          token: m.token === auth.token ? auth.token : undefined,
        })),
      };
    },
    {
      query: z.object({ roomId: z.string() }),
    },
  )
  .get(
    "/file/:id",
    async ({ auth, params, query, set, status, redirect }) => {
      const file = await redis.hget<RoomFile>(filesKey(auth.roomId), params.id);
      if (!file) return status(404, "File not found");

      const { url } = await bucket.signedReadUrl(file.path, {
        expiresIn: "2m",
        downloadAs: query.download ? file.name : undefined,
      });
      set.headers["cache-control"] = "no-store";
      return redirect(url, 302);
    },
    {
      params: z.object({ id: z.string() }),
      query: z.object({ roomId: z.string(), download: z.string().optional() }),
    },
  );

// Public on purpose: it only removes files of rooms that have already ended.
const cleanup = new Elysia().get("/cleanup", async () => {
  await sweepExpiredRoomFiles();
  return { ok: true };
});

const app = new Elysia({ prefix: "/api" }).use(cleanup).use(rooms).use(messages);

export const GET = app.fetch;
export const POST = app.fetch;
export const DELETE = app.fetch;

export type App = typeof app;
export { app };
