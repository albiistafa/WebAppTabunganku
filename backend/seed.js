// Runs schema.sql then inserts demo data mirroring the frontend mock, so the
// same demo logins and parent's children work against the real DB.
import fs from "node:fs";
import bcrypt from "bcryptjs";
import { pool } from "./db.js";

const first = ["Ahmad", "Siti", "Budi", "Dewi", "Fikri", "Nabila", "Rizki", "Aisyah", "Yusuf", "Zahra", "Hamzah", "Laila"];
const last = ["Fauzi", "Aminah", "Santoso", "Lestari", "Ramadhan", "Putri", "Hakim", "Nur", "Ibrahim", "Salsabila"];
const placement = [[3, 1], [4, 2], [2, 3], [3, 4], [5, 5]]; // [education_level_id, class_id]

export async function seed() {
  await pool.query(fs.readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const hash = await bcrypt.hash("password", 10);

  for (const [i, [code, name]] of [["KBM", "Kelompok Belajar Mengajar"], ["TK", "Taman Kanak-kanak"], ["MI", "Madrasah Ibtidaiyah"], ["MTS", "Madrasah Tsanawiyah"], ["MA", "Madrasah Aliyah"]].entries())
    await pool.query("INSERT INTO education_levels(code, name, sort_order) VALUES ($1, $2, $3)", [code, name, i]);

  for (const [lvl, name] of [[3, "MI 1A"], [4, "MTS 1A"], [2, "TK A"], [3, "MI 2A"], [5, "MA 1A"]])
    await pool.query("INSERT INTO classes(education_level_id, name, academic_year) VALUES ($1, $2, '2025/2026')", [lvl, name]);

  for (const [r, name, email, phone] of [
    ["super_admin", "Super Admin", "superadmin@sekolah.id", null],
    ["yayasan", "Admin Yayasan", "yayasan@sekolah.id", null],
    ["admin_tabungan", "Admin Tabungan", "admin@sekolah.id", null],
    ["parent", "Budi Santoso", "parent@sekolah.id", "081234567890"],
  ]) await pool.query("INSERT INTO users(role, name, email, phone, password_hash) VALUES ($1::user_role, $2, $3, $4, $5)", [r, name, email, phone, hash]);

  for (let i = 0; i < 22; i++) {
    const [lvl, cls] = placement[i % placement.length];
    const name = `${first[i % first.length]} ${last[(i * 3) % last.length]}`;
    const status = i % 11 === 10 ? "transferred" : "active";
    const sid = (await pool.query("INSERT INTO students(nisn, barcode_value, name, education_level_id, class_id, status) VALUES ($1, $2, $3, $4, $5, $6::student_status) RETURNING id", [String(1001 + i), `BC${1001 + i}`, name, lvl, cls, status])).rows[0].id;
    await pool.query("INSERT INTO savings_accounts(student_id, balance) VALUES ($1, $2)", [sid, 50000 + ((i * 47) % 19) * 25000]);
  }

  await pool.query("INSERT INTO student_parent(student_id, parent_user_id) VALUES (1, 4), (2, 4)");

  for (let i = 0; i < 28; i++) {
    const isW = i % 5 === 0;
    const amount = (((i * 13) % 20) + 1) * 25000;
    const accId = (await pool.query("SELECT id FROM savings_accounts WHERE student_id = $1", [(i % 22) + 1])).rows[0].id;
    const created = new Date(Date.now() - (i % 4) * 86400000 - i * 600000).toISOString();
    await pool.query("INSERT INTO transactions(savings_account_id, type, channel, amount, fee, balance_after, actor_user_id, created_at) VALUES ($1, $2::transaction_type, 'manual', $3, $4, $5, 3, $6)", [accId, isW ? "withdrawal" : "deposit", amount, isW ? Math.floor(amount * 0.05) : 0, amount, created]);
  }

  await pool.query("INSERT INTO system_logs(message) VALUES ('System initialized')");
  console.log("Seeded. Demo logins: superadmin@ / yayasan@ / admin@ / parent@sekolah.id — password: password");
}

// CLI: `node seed.js` seeds then exits. Imported (by start.js), it just exports seed().
if (process.argv[1]?.endsWith("seed.js")) {
  seed().then(() => pool.end()).catch((e) => { console.error(e); process.exit(1); });
}
