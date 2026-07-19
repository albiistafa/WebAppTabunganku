// One runnable check for the money path. Requires the API + seeded DB running.
// Run: npm run smoke  (set BASE if not localhost:8000)
import assert from "node:assert/strict";

const BASE = process.env.BASE || "http://localhost:8000";
const login = async (email) => (await (await fetch(`${BASE}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "password" }) })).json());
const call = (token, path, body) => fetch(`${BASE}${path}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });

const admin = await login("admin@sekolah.id");
const parent = await login("parent@sekolah.id");
assert.ok(admin.token && parent.token, "login works");

// deposit 100k to student 1 (admin), then withdraw 50k (parent) — check fee + balance
const before = (await (await fetch(`${BASE}/savings-accounts/1`, { headers: { Authorization: `Bearer ${parent.token}` } })).json()).balance;
const dep = await (await call(admin.token, "/transactions/deposit", { student_id: 1, amount: 100000, channel: "manual" })).json();
assert.equal(dep.balance_after, before + 100000, "deposit updates balance");

const wd = await (await call(parent.token, "/transactions/withdraw", { student_id: 1, amount: 50000 })).json();
assert.equal(wd.fee, 2500, "5% fee");
assert.equal(wd.payout, 47500, "payout = amount - fee");
assert.equal(wd.balance_after, before + 100000 - 50000, "withdrawal debits full amount");

// overdraw is rejected
const over = await call(parent.token, "/transactions/withdraw", { student_id: 1, amount: 99999999 });
assert.equal(over.status, 400, "overdraw rejected");

// a parent cannot withdraw from a child that isn't theirs (student 3)
const notMine = await call(parent.token, "/transactions/withdraw", { student_id: 3, amount: 1000 });
assert.equal(notMine.status, 403, "cross-child withdrawal blocked");

console.log("smoke OK: fee, balance, overdraw guard, ownership guard");
