// Container entrypoint: wait for Postgres, seed it once if empty, start the API.
import { pool } from "./db.js";
import { seed } from "./seed.js";

async function waitForDb(retries = 30) {
  for (let i = 0; i < retries; i++) {
    try {
      await pool.query("SELECT 1");
      return;
    } catch {
      console.log("waiting for database…");
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error("database not reachable");
}

async function ensureSeeded() {
  try {
    const { rows } = await pool.query("SELECT count(*)::int AS n FROM users");
    if (rows[0].n > 0) return console.log("database already seeded — skipping");
  } catch {
    /* tables don't exist yet → seed below */
  }
  console.log("seeding database…");
  await seed();
}

await waitForDb();
await ensureSeeded();
await import("./index.js"); // starts app.listen
