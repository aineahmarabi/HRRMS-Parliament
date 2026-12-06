import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { SignedUpload, Storage } from "./types";

export type S3Config = { endpoint?: string; region: string; bucket: string; accessKeyId: string; secretAccessKey: string; forcePathStyle: boolean };

/** Plain S3 API only (PutObject / GetObject / HeadObject / DeleteObject + presigned PUT). */
export class S3Storage implements Storage {
  private client: S3Client;
  constructor(private cfg: S3Config) {
    this.client = new S3Client({
      region: cfg.region, endpoint: cfg.endpoint || undefined, forcePathStyle: cfg.forcePathStyle,
      credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
      // R2 and several S3-compatible stores reject the SDK's default optional checksums.
      requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED",
    });
  }
  private Bucket = () => this.cfg.bucket;

  async put(key: string, body: Buffer, contentType: string) {
    await this.client.send(new PutObjectCommand({ Bucket: this.Bucket(), Key: key, Body: body, ContentType: contentType }));
  }
  async getStream(key: string) {
    try {
      const r = await this.client.send(new GetObjectCommand({ Bucket: this.Bucket(), Key: key }));
      if (!r.Body) return null;
      return { stream: r.Body.transformToWebStream() as ReadableStream<Uint8Array>, size: r.ContentLength ?? null };
    } catch (e) { if (isMissing(e)) return null; throw e; }
  }
  async stat(key: string) {
    try {
      const r = await this.client.send(new HeadObjectCommand({ Bucket: this.Bucket(), Key: key }));
      return { size: r.ContentLength ?? 0 };
    } catch (e) { if (isMissing(e)) return null; throw e; }
  }
  async readHead(key: string, bytes: number) {
    const r = await this.client.send(new GetObjectCommand({ Bucket: this.Bucket(), Key: key, Range: `bytes=0-${bytes - 1}` }));
    return Buffer.from(await r.Body!.transformToByteArray());
  }
  async delete(key: string) { await this.client.send(new DeleteObjectCommand({ Bucket: this.Bucket(), Key: key })); }

  async getSignedUploadUrl(key: string, o: { contentType: string; expiresInSec: number }): Promise<SignedUpload> {
    const url = await getSignedUrl(this.client, new PutObjectCommand({ Bucket: this.Bucket(), Key: key, ContentType: o.contentType }), { expiresIn: o.expiresInSec });
    return { url, method: "PUT", headers: { "Content-Type": o.contentType } };
  }
}

function isMissing(e: unknown) {
  const x = e as { name?: string; $metadata?: { httpStatusCode?: number } };
  return x?.name === "NoSuchKey" || x?.name === "NotFound" || x?.$metadata?.httpStatusCode === 404;
}
