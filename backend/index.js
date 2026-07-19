import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import "dotenv/config";
import { query, tx } from "./db.js";

const SECRET = process.env.JWT_SECRET || "dev-secret";
const FEE_RATE = 0.05;

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json());

// ---- helpers ----
class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const one = async (sql, params) => (await query(sql, params)).rows[0];
const many = async (sql, params) => (await query(sql, params)).rows;
const intOrNull = (v) => (v === undefined || v === "" || v === null ? null : Number(v));
const posInt = (v) => (Number.isInteger(v) && v > 0 ? v : null);

function auth(req, _res, next) {
  const h = req.headers.authorization;
  const token = h?.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) throw new ApiError(401, "Unauthorized");
  try {
    req.user = jwt.verify(token, SECRET); // { id, role }
    next();
  } catch {
    throw new ApiError(401, "Token tidak valid");
  }
}
const role = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) throw new ApiError(403, "Akses ditolak");
  next();
};

// Partial update with a column whitelist (table/columns are code-controlled).
async function patchRow(table, id, body, allowed, returning) {
  const keys = Object.keys(body).filter((k) => allowed.includes(k));
  if (!keys.length) return one(`SELECT ${returning} FROM ${table} WHERE id = $1`, [id]);
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(", ");
  return one(`UPDATE ${table} SET ${sets} WHERE id = $1 RETURNING ${returning}`, [id, ...keys.map((k) => body[k])]);
}

const STAFF = ["admin_tabungan", "yayasan", "super_admin"];
const MANAGER = ["yayasan", "super_admin"];

// ---------- auth ----------
app.post("/auth/login", wrap(async (req, res) => {
  const { email, password } = req.body;
  const u = await one("SELECT id, role, name, email, phone, password_hash FROM users WHERE email = $1", [email]);
  if (!u || !(await bcrypt.compare(password ?? "", u.password_hash))) throw new ApiError(401, "Email atau password salah");
  const user = { id: u.id, role: u.role, name: u.name, email: u.email, phone: u.phone };
  res.json({ token: jwt.sign({ id: u.id, role: u.role }, SECRET, { expiresIn: "7d" }), user });
}));
app.post("/auth/logout", (_req, res) => res.status(204).end());
app.get("/auth/me", auth, wrap(async (req, res) => {
  res.json(await one("SELECT id, role, name, email, phone FROM users WHERE id = $1", [req.user.id]));
}));

// ---------- education levels ----------
app.get("/education-levels", auth, wrap(async (_req, res) => res.json(await many("SELECT id, code, name FROM education_levels ORDER BY sort_order, id"))));
app.post("/education-levels", auth, role(...MANAGER), wrap(async (req, res) => res.json(await one("INSERT INTO education_levels(code, name) VALUES ($1, $2) RETURNING id, code, name", [req.body.code, req.body.name]))));
app.patch("/education-levels/:id", auth, role(...MANAGER), wrap(async (req, res) => res.json(await patchRow("education_levels", req.params.id, req.body, ["code", "name"], "id, code, name"))));
app.delete("/education-levels/:id", auth, role(...MANAGER), wrap(async (req, res) => { await query("DELETE FROM education_levels WHERE id = $1", [req.params.id]); res.status(204).end(); }));

// ---------- classes ----------
app.get("/classes", auth, wrap(async (req, res) => {
  const level = intOrNull(req.query.education_level_id);
  res.json(await many("SELECT id, education_level_id, name, academic_year FROM classes WHERE ($1::int IS NULL OR education_level_id = $1) ORDER BY id", [level]));
}));
app.post("/classes", auth, role(...MANAGER), wrap(async (req, res) => res.json(await one("INSERT INTO classes(education_level_id, name, academic_year) VALUES ($1, $2, $3) RETURNING id, education_level_id, name, academic_year", [req.body.education_level_id, req.body.name, req.body.academic_year]))));
app.patch("/classes/:id", auth, role(...MANAGER), wrap(async (req, res) => res.json(await patchRow("classes", req.params.id, req.body, ["education_level_id", "name", "academic_year"], "id, education_level_id, name, academic_year"))));
app.delete("/classes/:id", auth, role(...MANAGER), wrap(async (req, res) => { await query("DELETE FROM classes WHERE id = $1", [req.params.id]); res.status(204).end(); }));

// ---------- students ----------
const STUDENT_COLS = "s.id, s.nisn, s.barcode_value, s.name, s.education_level_id, s.class_id, s.status, COALESCE(a.balance, 0) AS balance, (SELECT sp.parent_user_id FROM student_parent sp WHERE sp.student_id = s.id ORDER BY sp.parent_user_id LIMIT 1) AS parent_user_id";
const STUDENT_JOIN = "FROM students s LEFT JOIN savings_accounts a ON a.student_id = s.id";

app.get("/students", auth, wrap(async (req, res) => {
  const { search, level_id, class_id, status } = req.query;
  const where = [];
  const params = [];
  if (search) { params.push(`%${search}%`); where.push(`(s.name ILIKE $${params.length} OR s.nisn ILIKE $${params.length})`); }
  if (level_id) { params.push(Number(level_id)); where.push(`s.education_level_id = $${params.length}`); }
  if (class_id) { params.push(Number(class_id)); where.push(`s.class_id = $${params.length}`); }
  if (status) { params.push(status); where.push(`s.status = $${params.length}::student_status`); }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const page = Math.max(1, Number(req.query.page ?? 1));
  const perPage = Math.max(1, Number(req.query.per_page ?? 8));
  const total = (await one(`SELECT count(*) FROM students s ${clause}`, params)).count;
  const data = await many(`SELECT ${STUDENT_COLS} ${STUDENT_JOIN} ${clause} ORDER BY s.id LIMIT ${perPage} OFFSET ${(page - 1) * perPage}`, params);
  res.json({ data, total, page, per_page: perPage });
}));
app.get("/students/lookup", auth, wrap(async (req, res) => {
  const s = await one(`SELECT ${STUDENT_COLS} ${STUDENT_JOIN} WHERE s.nisn = $1 OR s.barcode_value = $1`, [req.query.code ?? ""]);
  if (!s) throw new ApiError(404, "Siswa tidak ditemukan");
  res.json(s);
}));
app.post("/students", auth, role(...MANAGER), wrap(async (req, res) => {
  const { nisn, name, education_level_id, class_id, parent_user_id } = req.body;
  const student = await tx(async (c) => {
    const s = (await c.query("INSERT INTO students(nisn, barcode_value, name, education_level_id, class_id) VALUES ($1, $2, $3, $4, $5) RETURNING id", [nisn, req.body.barcode_value || `BC${nisn}`, name, education_level_id, class_id || null])).rows[0];
    await c.query("INSERT INTO savings_accounts(student_id, balance) VALUES ($1, 0)", [s.id]);
    if (parent_user_id) await c.query("INSERT INTO student_parent(student_id, parent_user_id) VALUES ($1, $2)", [s.id, parent_user_id]);
    return s.id;
  });
  res.json(await one(`SELECT ${STUDENT_COLS} ${STUDENT_JOIN} WHERE s.id = $1`, [student]));
}));
app.patch("/students/:id", auth, role(...MANAGER), wrap(async (req, res) => {
  await patchRow("students", req.params.id, req.body, ["nisn", "name", "education_level_id", "class_id", "status"], "id");
  // ponytail: single-wali model — replace the link. Multi-guardian → keep rows.
  if ("parent_user_id" in req.body) {
    await query("DELETE FROM student_parent WHERE student_id = $1", [req.params.id]);
    if (req.body.parent_user_id) await query("INSERT INTO student_parent(student_id, parent_user_id) VALUES ($1, $2)", [req.params.id, req.body.parent_user_id]);
  }
  res.json(await one(`SELECT ${STUDENT_COLS} ${STUDENT_JOIN} WHERE s.id = $1`, [req.params.id]));
}));
app.delete("/students/:id", auth, role(...MANAGER), wrap(async (req, res) => { await query("DELETE FROM students WHERE id = $1", [req.params.id]); res.status(204).end(); }));

// ---------- parents (users with role='parent') ----------
app.get("/parents", auth, role(...MANAGER), wrap(async (_req, res) => res.json(await many("SELECT id, name, email, COALESCE(phone, '') AS phone FROM users WHERE role = 'parent' ORDER BY id"))));
app.post("/parents", auth, role(...MANAGER), wrap(async (req, res) => {
  const hash = await bcrypt.hash("password", 10);
  res.json(await one("INSERT INTO users(role, name, email, phone, password_hash) VALUES ('parent', $1, $2, $3, $4) RETURNING id, name, email, phone", [req.body.name, req.body.email, req.body.phone, hash]));
}));
app.patch("/parents/:id", auth, role(...MANAGER), wrap(async (req, res) => res.json(await patchRow("users", req.params.id, req.body, ["name", "email", "phone"], "id, name, email, phone"))));
app.delete("/parents/:id", auth, role(...MANAGER), wrap(async (req, res) => { await query("DELETE FROM users WHERE id = $1", [req.params.id]); res.status(204).end(); }));
app.get("/parents/:id/children", auth, wrap(async (req, res) => {
  res.json(await many(`SELECT ${STUDENT_COLS} ${STUDENT_JOIN} JOIN student_parent sp ON sp.student_id = s.id WHERE sp.parent_user_id = $1 ORDER BY s.id`, [req.params.id]));
}));

// ---------- users (super_admin) ----------
app.get("/users", auth, role("super_admin"), wrap(async (_req, res) => res.json(await many("SELECT id, role, name, email, phone FROM users ORDER BY id"))));
app.post("/users", auth, role("super_admin"), wrap(async (req, res) => {
  const hash = await bcrypt.hash("password", 10);
  res.json(await one("INSERT INTO users(role, name, email, phone, password_hash) VALUES ($1::user_role, $2, $3, $4, $5) RETURNING id, role, name, email", [req.body.role, req.body.name, req.body.email, req.body.phone, hash]));
}));
app.patch("/users/:id", auth, role("super_admin"), wrap(async (req, res) => res.json(await patchRow("users", req.params.id, req.body, ["role", "name", "email", "phone"], "id, role, name, email"))));
app.delete("/users/:id", auth, role("super_admin"), wrap(async (req, res) => { await query("DELETE FROM users WHERE id = $1", [req.params.id]); res.status(204).end(); }));

// ---------- savings accounts ----------
app.get("/savings-accounts/:studentId/transactions", auth, wrap(async (req, res) => {
  res.json(await many("SELECT t.id, t.type, t.amount, t.fee, t.balance_after, t.created_at FROM transactions t JOIN savings_accounts a ON a.id = t.savings_account_id WHERE a.student_id = $1 ORDER BY t.created_at DESC", [req.params.studentId]));
}));
app.get("/savings-accounts/:studentId", auth, wrap(async (req, res) => {
  const student = await one(`SELECT ${STUDENT_COLS} ${STUDENT_JOIN} WHERE s.id = $1`, [req.params.studentId]);
  if (!student) throw new ApiError(404, "Rekening tidak ditemukan");
  res.json({ balance: student.balance, student });
}));

// ---------- transactions ----------
app.post("/transactions/deposit", auth, role("admin_tabungan", "super_admin"), wrap(async (req, res) => {
  const amount = posInt(req.body.amount);
  if (!amount) throw new ApiError(400, "Jumlah tidak valid");
  const channel = ["manual", "barcode", "gateway"].includes(req.body.channel) ? req.body.channel : "manual";
  const out = await tx(async (c) => {
    const acc = (await c.query("SELECT id, balance FROM savings_accounts WHERE student_id = $1 FOR UPDATE", [req.body.student_id])).rows[0];
    if (!acc) throw new ApiError(404, "Rekening tidak ditemukan");
    const newBal = acc.balance + amount;
    await c.query("UPDATE savings_accounts SET balance = $1 WHERE id = $2", [newBal, acc.id]);
    return (await c.query("INSERT INTO transactions(savings_account_id, type, channel, amount, fee, balance_after, actor_user_id) VALUES ($1, 'deposit', $2::transaction_channel, $3, 0, $4, $5) RETURNING id, type, amount, fee, balance_after, created_at", [acc.id, channel, amount, newBal, req.user.id])).rows[0];
  });
  res.json(out);
}));
app.post("/transactions/withdraw", auth, role("parent", "super_admin"), wrap(async (req, res) => {
  const amount = posInt(req.body.amount);
  if (!amount) throw new ApiError(400, "Jumlah tidak valid");
  // a parent may only withdraw from their own child's account
  if (req.user.role === "parent") {
    const owns = await one("SELECT 1 FROM student_parent WHERE student_id = $1 AND parent_user_id = $2", [req.body.student_id, req.user.id]);
    if (!owns) throw new ApiError(403, "Bukan anak Anda");
  }
  const out = await tx(async (c) => {
    // lock the row first so concurrent withdrawals serialize (no double-spend)
    const acc = (await c.query("SELECT id, balance FROM savings_accounts WHERE student_id = $1 FOR UPDATE", [req.body.student_id])).rows[0];
    if (!acc) throw new ApiError(404, "Rekening tidak ditemukan");
    const fee = Math.floor(amount * FEE_RATE);
    if (acc.balance < amount) throw new ApiError(400, "Saldo tidak mencukupi");
    const newBal = acc.balance - amount;
    await c.query("UPDATE savings_accounts SET balance = $1 WHERE id = $2", [newBal, acc.id]);
    const t = (await c.query("INSERT INTO transactions(savings_account_id, type, channel, amount, fee, balance_after, actor_user_id) VALUES ($1, 'withdrawal', 'manual', $2, $3, $4, $5) RETURNING id, type, amount, fee, balance_after, created_at", [acc.id, amount, fee, newBal, req.user.id])).rows[0];
    return { ...t, fee, payout: amount - fee };
  });
  res.json(out);
}));

// ---------- payments (Midtrans Snap) ----------
app.post("/payments/midtrans/charge", auth, role("parent", "super_admin"), wrap(async (req, res) => {
  const amount = posInt(req.body.amount);
  if (!amount) throw new ApiError(400, "Jumlah tidak valid");
  const order_id = `TBK-${req.body.student_id}-${Date.now()}`;
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) return res.json({ snap_token: `mock-snap-${order_id}`, order_id }); // no key → simulated
  const base = process.env.MIDTRANS_IS_PRODUCTION === "true" ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com";
  const headers = { "Content-Type": "application/json", Accept: "application/json", Authorization: "Basic " + Buffer.from(key + ":").toString("base64") };
  // Send Tabungan's webhook per-transaction so it works even when the Midtrans
  // account's global notification URL belongs to another app.
  if (process.env.MIDTRANS_NOTIFICATION_URL) headers["X-Override-Notification"] = process.env.MIDTRANS_NOTIFICATION_URL;
  const r = await fetch(`${base}/snap/v1/transactions`, {
    method: "POST",
    headers,
    body: JSON.stringify({ transaction_details: { order_id, gross_amount: amount } }),
  });
  if (!r.ok) throw new ApiError(502, "Gagal membuat transaksi Midtrans");
  res.json({ snap_token: (await r.json()).token, order_id });
}));
// Midtrans server-to-server callback. Credits the deposit idempotently.
app.post("/payments/midtrans/webhook", wrap(async (req, res) => {
  const { order_id, status_code, gross_amount, signature_key, transaction_status } = req.body;
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (key) {
    const expected = crypto.createHash("sha512").update(order_id + status_code + gross_amount + key).digest("hex");
    if (expected !== signature_key) throw new ApiError(403, "Signature tidak valid");
  }
  if (["settlement", "capture"].includes(transaction_status)) {
    const studentId = order_id.split("-")[1];
    const amount = Math.round(Number(gross_amount));
    await tx(async (c) => {
      if ((await c.query("SELECT 1 FROM transactions WHERE gateway_reference = $1", [order_id])).rowCount) return; // already credited
      const acc = (await c.query("SELECT id, balance FROM savings_accounts WHERE student_id = $1 FOR UPDATE", [studentId])).rows[0];
      if (!acc) return;
      const newBal = acc.balance + amount;
      await c.query("UPDATE savings_accounts SET balance = $1 WHERE id = $2", [newBal, acc.id]);
      await c.query("INSERT INTO transactions(savings_account_id, type, channel, amount, fee, balance_after, gateway_reference) VALUES ($1, 'deposit', 'gateway', $2, 0, $3, $4)", [acc.id, amount, newBal, order_id]);
    });
  }
  res.json({ ok: true });
}));

// ---------- migrations (naik kelas / pindah jenjang / pindah sekolah) ----------
async function migrate(c, studentId, type, { to_education_level_id = null, to_class_id = null, reason = null }, actorId) {
  const s = (await c.query("SELECT education_level_id, class_id FROM students WHERE id = $1 FOR UPDATE", [studentId])).rows[0];
  if (!s) throw new ApiError(404, "Siswa tidak ditemukan");
  await c.query(
    "INSERT INTO student_migration_history(student_id, migration_type, from_education_level_id, to_education_level_id, from_class_id, to_class_id, reason, actor_user_id) VALUES ($1, $2::migration_type, $3, $4, $5, $6, $7, $8)",
    [studentId, type, s.education_level_id, to_education_level_id ?? (type === "school_transfer" ? null : s.education_level_id), s.class_id, to_class_id, reason, actorId],
  );
}
app.post("/students/:id/promote", auth, role(...MANAGER), wrap(async (req, res) => {
  await tx(async (c) => {
    await migrate(c, req.params.id, "promotion", { to_class_id: req.body.to_class_id }, req.user.id);
    await c.query("UPDATE students SET class_id = $1 WHERE id = $2", [req.body.to_class_id, req.params.id]);
  });
  res.json(await one(`SELECT ${STUDENT_COLS} ${STUDENT_JOIN} WHERE s.id = $1`, [req.params.id]));
}));
app.post("/students/:id/transition-level", auth, role(...MANAGER), wrap(async (req, res) => {
  await tx(async (c) => {
    await migrate(c, req.params.id, "level_transition", { to_education_level_id: req.body.to_education_level_id, to_class_id: req.body.to_class_id }, req.user.id);
    await c.query("UPDATE students SET education_level_id = $1, class_id = $2 WHERE id = $3", [req.body.to_education_level_id, req.body.to_class_id, req.params.id]);
  });
  res.json(await one(`SELECT ${STUDENT_COLS} ${STUDENT_JOIN} WHERE s.id = $1`, [req.params.id]));
}));
app.post("/students/:id/transfer-out", auth, role(...MANAGER), wrap(async (req, res) => {
  await tx(async (c) => {
    await migrate(c, req.params.id, "school_transfer", { reason: req.body.reason }, req.user.id);
    await c.query("UPDATE students SET status = 'transferred' WHERE id = $1", [req.params.id]);
  });
  res.json(await one(`SELECT ${STUDENT_COLS} ${STUDENT_JOIN} WHERE s.id = $1`, [req.params.id]));
}));
app.get("/students/:id/migration-history", auth, role(...MANAGER), wrap(async (req, res) => {
  res.json(await many("SELECT id, student_id, migration_type, from_education_level_id, to_education_level_id, from_class_id, to_class_id, reason, created_at FROM student_migration_history WHERE student_id = $1 ORDER BY created_at DESC", [req.params.id]));
}));

// ---------- reports ----------
app.get("/reports/savings", auth, role(...STAFF), wrap(async (req, res) => {
  const params = [req.query.from || null, req.query.to || null, intOrNull(req.query.level_id), intOrNull(req.query.class_id)];
  const clause = `FROM transactions t JOIN savings_accounts a ON a.id = t.savings_account_id JOIN students s ON s.id = a.student_id
    WHERE ($1::timestamptz IS NULL OR t.created_at >= $1) AND ($2::timestamptz IS NULL OR t.created_at <= $2)
      AND ($3::int IS NULL OR s.education_level_id = $3) AND ($4::bigint IS NULL OR s.class_id = $4)`;
  const agg = await one(`SELECT
      COALESCE(SUM(amount) FILTER (WHERE type='deposit'), 0)::bigint AS total_deposit,
      COALESCE(SUM(amount) FILTER (WHERE type='withdrawal'), 0)::bigint AS total_withdrawal,
      COALESCE(SUM(fee), 0)::bigint AS total_fee,
      count(*) AS count ${clause}`, params);
  const page = Math.max(1, Number(req.query.page ?? 1));
  const perPage = Math.max(1, Number(req.query.per_page ?? 10));
  const items = await many(`SELECT t.id, t.type, t.amount, t.fee, t.balance_after, t.created_at ${clause} ORDER BY t.created_at DESC LIMIT ${perPage} OFFSET ${(page - 1) * perPage}`, params);
  res.json({ ...agg, page, per_page: perPage, items });
}));

// ---------- dashboard ----------
app.get("/dashboard/summary", auth, wrap(async (_req, res) => {
  res.json(await one(`SELECT
      (SELECT count(*) FROM students) AS total_siswa,
      (SELECT COALESCE(SUM(balance), 0)::bigint FROM savings_accounts) AS total_saldo,
      (SELECT COALESCE(SUM(amount), 0)::bigint FROM transactions WHERE type='deposit' AND created_at >= date_trunc('day', now())) AS setoran_hari_ini,
      (SELECT COALESCE(SUM(amount), 0)::bigint FROM transactions WHERE type='withdrawal' AND created_at >= date_trunc('day', now())) AS penarikan_hari_ini`));
}));

// ---------- logs ----------
app.get("/logs", auth, role("super_admin"), wrap(async (_req, res) => res.json(await many("SELECT id, message, created_at FROM system_logs ORDER BY created_at DESC"))));

// ---- error handler ----
app.use((err, _req, res, _next) => {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: err.message || "Server error" });
});

const port = process.env.PORT || 8000;
app.listen(port, () => console.log(`Tabunganku API on http://localhost:${port}`));
