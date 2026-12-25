import { InferRealtimeEvents, Realtime } from "@upstash/realtime";
import z from "zod";
import { redis } from "@/lib/redis"
const message =  z.object({
  id: z.string(),
  sender: z.string(),
  roomId: z.string(),
  timeStamp: z.number(),
  text: z.string(),
  token:z.string().optional(),
  attachment: z.object({
    id: z.string(),
    name: z.string(),
    type: z.string(),
    size: z.number(),
  }).optional()


})

const schema = {
  chat: {
    message
   ,
    destroy: z.object({
      isDestroyed: z.literal(true)
    })
  }
}

export const realtime = new Realtime({schema,redis})

export type RealtimeEvents = InferRealtimeEvents<typeof realtime>;
export type Message = z.infer<typeof message>
