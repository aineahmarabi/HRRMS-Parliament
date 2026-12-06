// Starts an embedded PostgreSQL for local dev/tests. Data persists in ./.pgdata.
// Production uses a real Postgres via DATABASE_URL (see docker-compose.yml).
import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";

const PORT = 54329;
const dir = "./.pgdata";

async function main() {
  const fresh = !fs.existsSync(`${dir}/PG_VERSION`);
  const pg = new EmbeddedPostgres({
    databaseDir: dir, user: "parliament", password: "parliament", port: PORT, persistent: true, initdbFlags: ["--encoding=UTF8", "--locale=C"],
  });
  if (fresh) await pg.initialise();
  await pg.start();
  if (fresh) await pg.createDatabase("hrms");
  console.log(`Embedded PostgreSQL ready on port ${PORT}  (Ctrl+C to stop)`);
  const stop = async () => { await pg.stop(); process.exit(0); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  setInterval(() => {}, 1 << 30);
}
main().catch((e) => { console.error(e); process.exit(1); });
