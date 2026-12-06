/**
 * Verifies the deployment config end to end: `npm run check:env`.
 * Reads .env, then checks (1) the pooled and direct database URLs, (2) migrations applied, (3) the storage
 * driver: write, read back, presigned PUT, delete. Prints PASS/FAIL per check. Never prints secrets.
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import fs from "node:fs";
import path from "node:path";

let failed = 0;
const ok = (m: string) => console.log(`  PASS  ${m}`);
const bad = (m: string, e?: unknown) => { failed++; console.log(`  FAIL  ${m}${e ? ` - ${(e as Error).message?.split("\n")[0]}` : ""}`); };
const host = (u?: string) => { try { return new URL(u ?? "").host; } catch { return "(not set / invalid)"; } };

async function checkDb(label: string, url: string | undefined) {
  if (!url) return bad(`${label} is not set`);
  const db = new PrismaClient({ datasources: { db: { url } } });
  try {
    await db.$queryRaw`SELECT 1`;
    ok(`${label} connects (${host(url)})`);
    if (label === "DIRECT_URL") {
      const t = await db.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM information_schema.tables WHERE table_name = 'Placement'`;
      Number(t[0].n) > 0 ? ok("migrations are applied (Placement table exists)") : bad("migrations NOT applied: run `npm run db:deploy`");
    }
  } catch (e) { bad(`${label} failed (${host(url)})`, e); } finally { await db.$disconnect(); }
}

async function checkStorage() {
  const driver = process.env.STORAGE_DRIVER ?? "local";
  console.log(`\nStorage driver: ${driver}`);
  if (driver === "local") {
    const dir = path.resolve(process.env.UPLOAD_DIR ?? "./uploads");
    try { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, ".check"); fs.writeFileSync(f, "x"); fs.unlinkSync(f); ok(`upload dir writable (${dir})`); }
    catch (e) { bad("upload dir not writable", e); }
    return;
  }
  const need = ["S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "S3_ENDPOINT"].filter((k) => !process.env[k]);
  if (need.length) return bad(`missing: ${need.join(", ")}`);
  const bucket = process.env.S3_BUCKET!;
  const s3 = new S3Client({
    region: process.env.S3_REGION || "auto", endpoint: process.env.S3_ENDPOINT, forcePathStyle: (process.env.S3_FORCE_PATH_STYLE ?? "true") === "true",
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! },
    requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED",
  });
  const key = `_healthcheck/${Date.now()}.txt`;
  try {
    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: Buffer.from("ok"), ContentType: "text/plain" })); ok("server-side write");
    const got = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key })); (await got.Body!.transformToString()) === "ok" ? ok("read back") : bad("read back mismatch");
    const url = await getSignedUrl(s3, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: "text/plain" }), { expiresIn: 60 });
    const r = await fetch(url, { method: "PUT", headers: { "Content-Type": "text/plain" }, body: "ok2" });
    r.ok ? ok("presigned PUT (what the browser uses)") : bad(`presigned PUT returned ${r.status}`);
    await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key })); ok("delete");
    const anon = await fetch(`${process.env.S3_ENDPOINT}/${bucket}/${key}`);
    anon.status === 403 || anon.status === 401 || anon.status === 404 ? ok("bucket is not publicly readable") : bad(`anonymous GET returned ${anon.status}: bucket may be public`);
  } catch (e) { bad("storage check failed", e); }
}

(async () => {
  console.log("Database");
  await checkDb("DATABASE_URL", process.env.DATABASE_URL);
  await checkDb("DIRECT_URL", process.env.DIRECT_URL);
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32 || /change-me/i.test(process.env.SESSION_SECRET)) bad("SESSION_SECRET must be 32+ random characters (not the example value)"); else ok("SESSION_SECRET looks strong");
  await checkStorage();
  console.log(failed ? `\n${failed} check(s) failed.` : "\nAll checks passed.");
  process.exit(failed ? 1 : 0);
})();
