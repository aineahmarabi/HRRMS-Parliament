export type SignedUpload = { url: string; method: "PUT"; headers: Record<string, string> };

/**
 * Portable object-storage contract. Nothing here is specific to any vendor: the S3 driver uses only the
 * plain S3 API, so Cloudflare R2, MinIO, Ceph or a Kenya-hosted S3-compatible store all work via env vars.
 */
export interface Storage {
  /** Server-side write (small files, tests, migrations). */
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  /** Stream an object back. Returns null when it does not exist. */
  getStream(key: string): Promise<{ stream: ReadableStream<Uint8Array>; size: number | null } | null>;
  /** Object size in bytes, or null when it does not exist. */
  stat(key: string): Promise<{ size: number } | null>;
  /** First `bytes` bytes, used to sniff the real file type after a direct upload. */
  readHead(key: string, bytes: number): Promise<Buffer>;
  delete(key: string): Promise<void>;
  /** Short-lived URL the browser can PUT the file to directly. Only issue after authorising the user. */
  getSignedUploadUrl(key: string, opts: { contentType: string; maxBytes: number; expiresInSec: number }): Promise<SignedUpload>;
}
