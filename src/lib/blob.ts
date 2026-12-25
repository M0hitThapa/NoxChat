import { Bucket } from "@upstash/blob";

// Server only: reads UPSTASH_BLOB_TOKEN
export const bucket = Bucket.fromEnv();
