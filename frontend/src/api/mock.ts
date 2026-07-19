// ponytail: whole backend simulated client-side (localStorage) so every
// screen is clickable before the real API exists. Swap out by deleting this
// file and the USE_MOCK branch in client.ts once the backend team ships
// endpoints matching propose_claude.md's contract — nothing else changes.
import type {
  EducationLevel,
  MigrationRecord,
  SchoolClass,
  Student,
  Transaction,
  User,
} from "./types";

const STORAGE_KEY = "tabunganku_mockdb";
const WITHDRAWAL_FEE_RATE = 0.05;

interface DB {
  educationLevels: EducationLevel[];
  classes: SchoolClass[];
  users: (User & { password: string })[];
  studentParent: { student_id: string; parent_user_id: string }[];
  students: Omit<Student, "balance">[];
  savingsAccounts: { id: string; student_id: string; balance: number }[];
  transactions: (Transaction & { savings_account_id: string; actor_user_id: string })[];
  migrationHistory: MigrationRecord[];
  logs: { id: string; message: string; created_at: string }[];
}

// Deterministic so both call sites (students + matching savingsAccounts) agree.
function seedStudents(): Omit<Student, "balance">[] {
  const first = ["Ahmad", "Siti", "Budi", "Dewi", "Fikri", "Nabila", "Rizki", "Aisyah", "Yusuf", "Zahra", "Hamzah", "Laila"];
  const last = ["Fauzi", "Aminah", "Santoso", "Lestari", "Ramadhan", "Putri", "Hakim", "Nur", "Ibrahim", "Salsabila"];
  const placement: [string, string][] = [["3", "1"], ["4", "2"], ["2", "3"], ["3", "4"], ["5", "5"]];
  return Array.from({ length: 22 }, (_, i) => {
    const [level, cls] = placement[i % placement.length];
    return {
      id: `s${i + 1}`,
      nisn: String(1001 + i),
      barcode_value: `BC${1001 + i}`,
      name: `${first[i % first.length]} ${last[(i * 3) % last.length]}`,
      education_level_id: level,
      class_id: cls,
      status: i % 11 === 10 ? ("transferred" as const) : ("active" as const),
    };
  });
}

// ~28 transactions spread over today + past days so report pagination shows.
function seedTransactions(): DB["transactions"] {
  return Array.from({ length: 28 }, (_, i) => {
    const isWithdrawal = i % 5 === 0;
    const amount = (((i * 13) % 20) + 1) * 25000;
    const accountId = `a${(i % 22) + 1}`;
    return {
      id: `t${i + 1}`,
      savings_account_id: accountId,
      type: isWithdrawal ? ("withdrawal" as const) : ("deposit" as const),
      channel: "manual" as const,
      amount,
      fee: isWithdrawal ? Math.floor(amount * 0.05) : 0,
      balance_after: amount,
      actor_user_id: "u3",
      created_at: new Date(Date.now() - (i % 4) * 86400000 - i * 600000).toISOString(),
    };
  });
}

function seed(): DB {
  return {
    educationLevels: [
      { id: "1", code: "KBM", name: "Kelompok Belajar Mengajar" },
      { id: "2", code: "TK", name: "Taman Kanak-kanak" },
      { id: "3", code: "MI", name: "Madrasah Ibtidaiyah" },
      { id: "4", code: "MTS", name: "Madrasah Tsanawiyah" },
      { id: "5", code: "MA", name: "Madrasah Aliyah" },
    ],
    classes: [
      { id: "1", education_level_id: "3", name: "MI 1A", academic_year: "2025/2026" },
      { id: "2", education_level_id: "4", name: "MTS 1A", academic_year: "2025/2026" },
      { id: "3", education_level_id: "2", name: "TK A", academic_year: "2025/2026" },
      { id: "4", education_level_id: "3", name: "MI 2A", academic_year: "2025/2026" },
      { id: "5", education_level_id: "5", name: "MA 1A", academic_year: "2025/2026" },
    ],
    users: [
      { id: "u1", role: "super_admin", name: "Super Admin", email: "superadmin@sekolah.id", password: "password" },
      { id: "u2", role: "yayasan", name: "Admin Yayasan", email: "yayasan@sekolah.id", password: "password" },
      { id: "u3", role: "admin_tabungan", name: "Admin Tabungan", email: "admin@sekolah.id", password: "password" },
      { id: "u4", role: "parent", name: "Budi Santoso", email: "parent@sekolah.id", phone: "081234567890", password: "password" },
    ],
    studentParent: [
      { student_id: "s1", parent_user_id: "u4" },
      { student_id: "s2", parent_user_id: "u4" },
    ],
    // ponytail: seed padded to ~22 students so pagination/filter/search are
    // visible in the demo — real data comes from the backend.
    students: seedStudents(),
    savingsAccounts: seedStudents().map((s, i) => ({ id: `a${i + 1}`, student_id: s.id, balance: 50000 + ((i * 47) % 19) * 25000 })),
    transactions: seedTransactions(),
    migrationHistory: [],
    logs: [
      { id: "l1", message: "System initialized", created_at: new Date().toISOString() },
    ],
  };
}

function load(): DB {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) return JSON.parse(raw);
  const db = seed();
  save(db);
  return db;
}

function save(db: DB) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

const genId = () => Math.random().toString(36).slice(2, 10);

function studentWithBalance(db: DB, s: Omit<Student, "balance">): Student {
  const acc = db.savingsAccounts.find((a) => a.student_id === s.id);
  const link = db.studentParent.find((sp) => sp.student_id === s.id);
  return { ...s, balance: acc?.balance ?? 0, parent_user_id: link?.parent_user_id ?? null };
}

function currentUser(db: DB, headers: HeadersInit | undefined): User | null {
  const auth = new Headers(headers).get("Authorization");
  const token = auth?.replace("Bearer ", "");
  const userId = token?.replace("mock-token-", "");
  const u = db.users.find((u) => u.id === userId);
  return u ? { id: u.id, role: u.role, name: u.name, email: u.email, phone: u.phone } : null;
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function mockRequest<T>(rawPath: string, init: RequestInit): Promise<T> {
  await new Promise((r) => setTimeout(r, 150)); // ponytail: fake latency so loading states are visible

  const db = load();
  const url = new URL(rawPath, "http://mock");
  const path = url.pathname;
  const q = url.searchParams;
  const method = (init.method ?? "GET").toUpperCase();
  const body = init.body ? JSON.parse(init.body as string) : {};
  const user = currentUser(db, init.headers);
  const seg = path.split("/").filter(Boolean); // e.g. ["students", "s1", "promote"]

  const requireAuth = () => {
    if (!user) throw new HttpError(401, "Unauthorized");
    return user;
  };

  try {
    // ---------- auth ----------
    if (method === "POST" && path === "/auth/login") {
      const u = db.users.find((u) => u.email === body.email && u.password === body.password);
      if (!u) throw new HttpError(401, "Email atau password salah");
      return { token: `mock-token-${u.id}`, user: { id: u.id, role: u.role, name: u.name, email: u.email, phone: u.phone } } as T;
    }
    if (method === "POST" && path === "/auth/logout") return undefined as T;
    if (method === "GET" && path === "/auth/me") return requireAuth() as T;

    // ---------- education levels ----------
    if (path === "/education-levels" && method === "GET") return db.educationLevels as T;
    if (path === "/education-levels" && method === "POST") {
      const row = { id: genId(), code: body.code, name: body.name };
      db.educationLevels.push(row);
      save(db);
      return row as T;
    }
    if (seg[0] === "education-levels" && seg[1] && method === "PATCH") {
      const row = db.educationLevels.find((r) => r.id === seg[1])!;
      Object.assign(row, body);
      save(db);
      return row as T;
    }
    if (seg[0] === "education-levels" && seg[1] && method === "DELETE") {
      db.educationLevels = db.educationLevels.filter((r) => r.id !== seg[1]);
      save(db);
      return undefined as T;
    }

    // ---------- classes ----------
    if (path === "/classes" && method === "GET") {
      const levelId = q.get("education_level_id");
      return db.classes.filter((c) => !levelId || c.education_level_id === levelId) as T;
    }
    if (path === "/classes" && method === "POST") {
      const row = { id: genId(), education_level_id: body.education_level_id, name: body.name, academic_year: body.academic_year };
      db.classes.push(row);
      save(db);
      return row as T;
    }
    if (seg[0] === "classes" && seg[1] && method === "PATCH") {
      const row = db.classes.find((r) => r.id === seg[1])!;
      Object.assign(row, body);
      save(db);
      return row as T;
    }
    if (seg[0] === "classes" && seg[1] && method === "DELETE") {
      db.classes = db.classes.filter((r) => r.id !== seg[1]);
      save(db);
      return undefined as T;
    }

    // ---------- students ----------
    if (path === "/students" && method === "GET") {
      let list = db.students;
      const search = q.get("search")?.toLowerCase();
      if (search) list = list.filter((s) => s.name.toLowerCase().includes(search) || s.nisn.includes(search));
      if (q.get("class_id")) list = list.filter((s) => s.class_id === q.get("class_id"));
      if (q.get("level_id")) list = list.filter((s) => s.education_level_id === q.get("level_id"));
      if (q.get("status")) list = list.filter((s) => s.status === q.get("status"));
      const page = Math.max(1, Number(q.get("page") ?? 1));
      const perPage = Math.max(1, Number(q.get("per_page") ?? 8));
      const start = (page - 1) * perPage;
      return {
        data: list.slice(start, start + perPage).map((s) => studentWithBalance(db, s)),
        total: list.length,
        page,
        per_page: perPage,
      } as T;
    }
    if (path === "/students/lookup" && method === "GET") {
      const code = q.get("code") ?? "";
      const s = db.students.find((s) => s.nisn === code || s.barcode_value === code);
      if (!s) throw new HttpError(404, "Siswa tidak ditemukan");
      return studentWithBalance(db, s) as T;
    }
    if (path === "/students" && method === "POST") {
      const row = { id: genId(), nisn: body.nisn, barcode_value: body.barcode_value || `BC${body.nisn}`, name: body.name, education_level_id: body.education_level_id, class_id: body.class_id || null, status: "active" as const };
      db.students.push(row);
      db.savingsAccounts.push({ id: genId(), student_id: row.id, balance: 0 });
      if (body.parent_user_id) db.studentParent.push({ student_id: row.id, parent_user_id: body.parent_user_id });
      save(db);
      return studentWithBalance(db, row) as T;
    }
    if (seg[0] === "students" && seg[1] && seg.length === 2 && method === "PATCH") {
      const row = db.students.find((r) => r.id === seg[1])!;
      if ("parent_user_id" in body) {
        db.studentParent = db.studentParent.filter((sp) => sp.student_id !== seg[1]);
        if (body.parent_user_id) db.studentParent.push({ student_id: seg[1], parent_user_id: body.parent_user_id });
        delete body.parent_user_id; // link lives in studentParent, not the student row
      }
      Object.assign(row, body);
      save(db);
      return studentWithBalance(db, row) as T;
    }
    if (seg[0] === "students" && seg[1] && seg.length === 2 && method === "DELETE") {
      db.students = db.students.filter((r) => r.id !== seg[1]);
      save(db);
      return undefined as T;
    }

    // ---------- parents ----------
    if (path === "/parents" && method === "GET") {
      return db.users.filter((u) => u.role === "parent").map((u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone ?? "" })) as T;
    }
    if (path === "/parents" && method === "POST") {
      const row = { id: genId(), role: "parent" as const, name: body.name, email: body.email, phone: body.phone, password: "password" };
      db.users.push(row);
      save(db);
      return { id: row.id, name: row.name, email: row.email, phone: row.phone } as T;
    }
    if (seg[0] === "parents" && seg[1] && seg.length === 2 && method === "PATCH") {
      const row = db.users.find((r) => r.id === seg[1])!;
      Object.assign(row, body);
      save(db);
      return { id: row.id, name: row.name, email: row.email, phone: row.phone } as T;
    }
    if (seg[0] === "parents" && seg[1] && seg.length === 2 && method === "DELETE") {
      db.users = db.users.filter((r) => r.id !== seg[1]);
      save(db);
      return undefined as T;
    }
    if (seg[0] === "parents" && seg[2] === "children" && method === "GET") {
      const studentIds = db.studentParent.filter((sp) => sp.parent_user_id === seg[1]).map((sp) => sp.student_id);
      return db.students.filter((s) => studentIds.includes(s.id)).map((s) => studentWithBalance(db, s)) as T;
    }

    // ---------- users (super_admin) ----------
    if (path === "/users" && method === "GET") {
      return db.users.map((u) => ({ id: u.id, role: u.role, name: u.name, email: u.email, phone: u.phone })) as T;
    }
    if (path === "/users" && method === "POST") {
      const row = { id: genId(), role: body.role, name: body.name, email: body.email, phone: body.phone, password: "password" };
      db.users.push(row);
      save(db);
      return { id: row.id, role: row.role, name: row.name, email: row.email } as T;
    }
    if (seg[0] === "users" && seg[1] && method === "PATCH") {
      const row = db.users.find((r) => r.id === seg[1])!;
      Object.assign(row, body);
      save(db);
      return { id: row.id, role: row.role, name: row.name, email: row.email } as T;
    }
    if (seg[0] === "users" && seg[1] && method === "DELETE") {
      db.users = db.users.filter((r) => r.id !== seg[1]);
      save(db);
      return undefined as T;
    }

    // ---------- savings accounts ----------
    if (seg[0] === "savings-accounts" && seg[2] === "transactions" && method === "GET") {
      const acc = db.savingsAccounts.find((a) => a.student_id === seg[1]);
      const list = db.transactions.filter((t) => t.savings_account_id === acc?.id);
      return list.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)) as T;
    }
    if (seg[0] === "savings-accounts" && seg[1] && seg.length === 2 && method === "GET") {
      const acc = db.savingsAccounts.find((a) => a.student_id === seg[1])!;
      const student = db.students.find((s) => s.id === seg[1])!;
      return { balance: acc.balance, student: studentWithBalance(db, student) } as T;
    }

    // ---------- transactions ----------
    if (path === "/transactions/deposit" && method === "POST") {
      const actor = requireAuth();
      const acc = db.savingsAccounts.find((a) => a.student_id === body.student_id)!;
      acc.balance += body.amount;
      const tx = { id: genId(), savings_account_id: acc.id, type: "deposit" as const, channel: body.channel ?? "manual", amount: body.amount, fee: 0, balance_after: acc.balance, actor_user_id: actor.id, created_at: new Date().toISOString() };
      db.transactions.push(tx);
      save(db);
      return tx as T;
    }
    if (path === "/transactions/withdraw" && method === "POST") {
      // ponytail: mock JS is single-threaded so no lock is simulated here —
      // the real backend MUST use SELECT...FOR UPDATE per propose_claude.md,
      // this mock only mirrors the fee math for the UI to render.
      const actor = requireAuth();
      const acc = db.savingsAccounts.find((a) => a.student_id === body.student_id)!;
      const fee = Math.floor(body.amount * WITHDRAWAL_FEE_RATE);
      const payout = body.amount - fee;
      if (acc.balance < body.amount) throw new HttpError(400, "Saldo tidak mencukupi");
      acc.balance -= body.amount;
      const tx = { id: genId(), savings_account_id: acc.id, type: "withdrawal" as const, channel: "manual" as const, amount: body.amount, fee, balance_after: acc.balance, actor_user_id: actor.id, created_at: new Date().toISOString() };
      db.transactions.push(tx);
      save(db);
      return { ...tx, fee, payout } as T;
    }

    // ---------- payments (Midtrans) ----------
    // Real backend: create an order, then POST to Midtrans Snap
    //   https://app.sandbox.midtrans.com/snap/v1/transactions
    // with Basic-auth SERVER_KEY + { transaction_details: { order_id, gross_amount } }
    // and return the { token } it responds with. The Server Key stays server-side.
    // A separate webhook (/payments/midtrans/webhook) credits the deposit on
    // settlement/capture — idempotent via order_id (see gateway_reference).
    if (path === "/payments/midtrans/charge" && method === "POST") {
      requireAuth();
      const orderId = `TBK-${body.student_id}-${Date.now()}`;
      return { snap_token: `mock-snap-${genId()}`, order_id: orderId } as T;
    }

    // ---------- migrations ----------
    if (seg[0] === "students" && seg[2] === "promote" && method === "POST") {
      const actor = requireAuth();
      const s = db.students.find((s) => s.id === seg[1])!;
      db.migrationHistory.push({ id: genId(), student_id: s.id, migration_type: "promotion", from_education_level_id: s.education_level_id, to_education_level_id: s.education_level_id, from_class_id: s.class_id, to_class_id: body.to_class_id, reason: null, created_at: new Date().toISOString() });
      s.class_id = body.to_class_id;
      save(db);
      void actor;
      return s as T;
    }
    if (seg[0] === "students" && seg[2] === "transition-level" && method === "POST") {
      const s = db.students.find((s) => s.id === seg[1])!;
      db.migrationHistory.push({ id: genId(), student_id: s.id, migration_type: "level_transition", from_education_level_id: s.education_level_id, to_education_level_id: body.to_education_level_id, from_class_id: s.class_id, to_class_id: body.to_class_id, reason: null, created_at: new Date().toISOString() });
      s.education_level_id = body.to_education_level_id;
      s.class_id = body.to_class_id;
      save(db);
      return s as T;
    }
    if (seg[0] === "students" && seg[2] === "transfer-out" && method === "POST") {
      const s = db.students.find((s) => s.id === seg[1])!;
      db.migrationHistory.push({ id: genId(), student_id: s.id, migration_type: "school_transfer", from_education_level_id: s.education_level_id, to_education_level_id: null, from_class_id: s.class_id, to_class_id: null, reason: body.reason, created_at: new Date().toISOString() });
      s.status = "transferred";
      save(db);
      return s as T;
    }
    if (seg[0] === "students" && seg[2] === "migration-history" && method === "GET") {
      return db.migrationHistory.filter((m) => m.student_id === seg[1]) as T;
    }

    // ---------- reports ----------
    if (path === "/reports/savings" && method === "GET") {
      const from = q.get("from");
      const to = q.get("to");
      const levelId = q.get("level_id");
      const classId = q.get("class_id");
      const studentIds = new Set(
        db.students.filter((s) => (!levelId || s.education_level_id === levelId) && (!classId || s.class_id === classId)).map((s) => s.id),
      );
      const accountIds = new Set(db.savingsAccounts.filter((a) => studentIds.has(a.student_id)).map((a) => a.id));
      const items = db.transactions.filter((t) => {
        if (!accountIds.has(t.savings_account_id)) return false;
        if (from && t.created_at < from) return false;
        if (to && t.created_at > to) return false;
        return true;
      });
      // aggregates cover the full filtered set; only the item list is paged.
      const page = Math.max(1, Number(q.get("page") ?? 1));
      const perPage = Math.max(1, Number(q.get("per_page") ?? 10));
      const start = (page - 1) * perPage;
      const sorted = items.slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
      return {
        total_deposit: items.filter((t) => t.type === "deposit").reduce((s, t) => s + t.amount, 0),
        total_withdrawal: items.filter((t) => t.type === "withdrawal").reduce((s, t) => s + t.amount, 0),
        total_fee: items.reduce((s, t) => s + t.fee, 0),
        count: items.length,
        page,
        per_page: perPage,
        items: sorted.slice(start, start + perPage),
      } as T;
    }

    // ---------- dashboard ----------
    if (path === "/dashboard/summary" && method === "GET") {
      const today = new Date().toISOString().slice(0, 10);
      const todayTx = db.transactions.filter((t) => t.created_at.startsWith(today));
      return {
        total_siswa: db.students.length,
        total_saldo: db.savingsAccounts.reduce((s, a) => s + a.balance, 0),
        setoran_hari_ini: todayTx.filter((t) => t.type === "deposit").reduce((s, t) => s + t.amount, 0),
        penarikan_hari_ini: todayTx.filter((t) => t.type === "withdrawal").reduce((s, t) => s + t.amount, 0),
      } as T;
    }

    // ---------- logs (super_admin, read-only) ----------
    if (path === "/logs" && method === "GET") return db.logs as T;

    throw new HttpError(404, `Mock route not found: ${method} ${path}`);
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(500, (e as Error).message);
  }
}
