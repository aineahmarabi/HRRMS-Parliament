import "server-only";
import path from "node:path";
import { LocalStorage } from "./local";
import { S3Storage } from "./s3";
import type { Storage } from "./types";

export type { Storage } from "./types";
let instance: Storage | null = null;

/** STORAGE_DRIVER=local (default) | s3. Switching drivers is an env-only change. */
export function getStorage(): Storage {
  if (instance) return instance;
  if ((process.env.STORAGE_DRIVER ?? "local") === "s3") {
    const need = (k: string) => { const v = process.env[k]; if (!v) throw new Error(`${k} is required when STORAGE_DRIVER=s3`); return v; };
    instance = new S3Storage({
      endpoint: process.env.S3_ENDPOINT || undefined, region: process.env.S3_REGION || "auto", bucket: need("S3_BUCKET"),
      accessKeyId: need("S3_ACCESS_KEY_ID"), secretAccessKey: need("S3_SECRET_ACCESS_KEY"),
      forcePathStyle: (process.env.S3_FORCE_PATH_STYLE ?? "true") === "true",
    });
  } else {
    instance = new LocalStorage(path.resolve(process.env.UPLOAD_DIR ?? "./uploads"));
  }
  return instance;
}
export const storageDriver = () => (process.env.STORAGE_DRIVER ?? "local");
