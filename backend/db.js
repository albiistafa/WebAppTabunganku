import pg from "pg";
import "dotenv/config";

// int8 (BIGINT) → Number. Every BIGINT here (money + ids) is well under 2^53,
// and the frontend contract expects numeric money and numeric-comparable ids.
pg.types.setTypeParser(20, (v) => (v === null ? null : Number(v)));

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const query = (text, params) => pool.query(text, params);

// Run fn inside one transaction on a dedicated client (required for FOR UPDATE).
export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const out = await fn(client);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
