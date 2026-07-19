# Core System Architecture — School Savings Web App

Scope: database schema, safe withdrawal logic, dual barcode scanning, and the
REST API contract the Vue prototype is being built against. Backend engine
(language/framework) and database engine (Postgres vs MySQL) are the backend
team's call — schema below targets **PostgreSQL**, with MySQL deltas noted
inline where syntax diverges.

---

## 1. Database Schema

Currency is always stored as **BIGINT in the smallest unit (Rupiah, no
decimals)** — never FLOAT/DECIMAL for money math. `student_migration_history`
is append-only (no UPDATE/DELETE) so promotion/transfer history can't be
silently rewritten.

```sql
-- ================= education_levels =================
CREATE TABLE education_levels (
    id          SMALLSERIAL PRIMARY KEY,
    code        VARCHAR(10) NOT NULL UNIQUE,   -- KBM, TK, MI, MTS, MA
    name        VARCHAR(100) NOT NULL,
    sort_order  SMALLINT NOT NULL DEFAULT 0     -- for progression order (KBM<TK<MI<MTS<MA)
);

-- ================= classes =================
CREATE TABLE classes (
    id                  BIGSERIAL PRIMARY KEY,
    education_level_id  SMALLINT NOT NULL REFERENCES education_levels(id),
    name                VARCHAR(50) NOT NULL,   -- e.g. "MI 3B", "MTS 1A"
    academic_year       VARCHAR(9) NOT NULL,    -- "2025/2026"
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (education_level_id, name, academic_year)
);
CREATE INDEX idx_classes_level ON classes(education_level_id);

-- ================= users =================
-- login accounts: parent, admin_tabungan, yayasan, super_admin
CREATE TYPE user_role AS ENUM ('parent', 'admin_tabungan', 'yayasan', 'super_admin');
-- MySQL: use VARCHAR + CHECK instead of a native ENUM type

CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    role            user_role NOT NULL,
    name            VARCHAR(150) NOT NULL,
    email           VARCHAR(150) NOT NULL UNIQUE,
    phone           VARCHAR(20),               -- WA notification target for parents
    password_hash   VARCHAR(255) NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ================= parents (profile, 1:1 with a 'parent' user) =================
CREATE TABLE parents (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    nik         VARCHAR(20)   -- national ID, optional but useful for verification
);

-- ================= students =================
CREATE TYPE student_status AS ENUM ('active', 'transferred', 'graduated', 'inactive');

CREATE TABLE students (
    id                  BIGSERIAL PRIMARY KEY,
    nisn                VARCHAR(20) NOT NULL UNIQUE,     -- National Student ID
    barcode_value       VARCHAR(64) NOT NULL UNIQUE,     -- printed barcode payload
    name                VARCHAR(150) NOT NULL,
    education_level_id  SMALLINT NOT NULL REFERENCES education_levels(id),
    class_id            BIGINT REFERENCES classes(id),
    status              student_status NOT NULL DEFAULT 'active',
    photo_url           TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_students_nisn ON students(nisn);        -- admin lookup by NISN
CREATE INDEX idx_students_barcode ON students(barcode_value); -- scanner lookup
CREATE INDEX idx_students_level ON students(education_level_id);
CREATE INDEX idx_students_class ON students(class_id);

-- ================= student_parent (many-to-many: siblings share a parent login) =================
CREATE TABLE student_parent (
    student_id  BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    parent_id   BIGINT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
    relation    VARCHAR(20) NOT NULL DEFAULT 'parent', -- father/mother/guardian
    PRIMARY KEY (student_id, parent_id)
);
CREATE INDEX idx_student_parent_parent ON student_parent(parent_id);

-- ================= savings_accounts =================
-- one ledger account per student; balance is a cached rollup, source of truth is transactions
CREATE TABLE savings_accounts (
    id              BIGSERIAL PRIMARY KEY,
    student_id      BIGINT NOT NULL UNIQUE REFERENCES students(id),
    balance         BIGINT NOT NULL DEFAULT 0 CHECK (balance >= 0),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ================= transactions =================
CREATE TYPE transaction_type AS ENUM ('deposit', 'withdrawal');
CREATE TYPE transaction_channel AS ENUM ('manual', 'barcode', 'gateway');

CREATE TABLE transactions (
    id                  BIGSERIAL PRIMARY KEY,
    savings_account_id  BIGINT NOT NULL REFERENCES savings_accounts(id),
    type                transaction_type NOT NULL,
    channel             transaction_channel NOT NULL,
    amount              BIGINT NOT NULL CHECK (amount > 0),   -- gross amount requested
    fee                 BIGINT NOT NULL DEFAULT 0 CHECK (fee >= 0), -- 5% fee, withdrawal only
    net_amount          BIGINT NOT NULL,                       -- amount credited/debited to balance
    balance_after       BIGINT NOT NULL,                       -- snapshot for audit trail
    actor_user_id       BIGINT REFERENCES users(id),            -- admin who recorded it, or parent (self-service)
    gateway_reference    VARCHAR(100),                          -- Midtrans order_id, null for manual/barcode
    note                TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_transactions_account_date ON transactions(savings_account_id, created_at DESC);
CREATE INDEX idx_transactions_date ON transactions(created_at); -- daily/monthly/yearly/custom reports
CREATE UNIQUE INDEX idx_transactions_gateway_ref ON transactions(gateway_reference) WHERE gateway_reference IS NOT NULL;

-- ================= student_migration_history =================
-- append-only log for naik kelas, pindah jenjang, pindah sekolah
CREATE TYPE migration_type AS ENUM ('promotion', 'level_transition', 'school_transfer');

CREATE TABLE student_migration_history (
    id                      BIGSERIAL PRIMARY KEY,
    student_id              BIGINT NOT NULL REFERENCES students(id),
    migration_type          migration_type NOT NULL,
    from_education_level_id SMALLINT REFERENCES education_levels(id),
    to_education_level_id   SMALLINT REFERENCES education_levels(id),
    from_class_id           BIGINT REFERENCES classes(id),
    to_class_id             BIGINT REFERENCES classes(id),
    reason                  TEXT,                    -- e.g. transfer school name/reason
    actor_user_id           BIGINT NOT NULL REFERENCES users(id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_migration_student ON student_migration_history(student_id, created_at DESC);
```

**MySQL notes**: replace `BIGSERIAL`/`SMALLSERIAL` with `BIGINT AUTO_INCREMENT`/
`SMALLINT AUTO_INCREMENT`, replace `TIMESTAMPTZ` with `TIMESTAMP`, replace the
`CREATE TYPE ... AS ENUM` statements with inline `ENUM(...)` columns (MySQL
has no standalone enum type), and the partial unique index on
`gateway_reference` needs a generated-column workaround since MySQL doesn't
support partial indexes.

---

## 2. Safe Withdrawal Logic (5% fee, row-level locking)

Withdrawal is **immediate self-service**: a parent triggers it directly, so
this path has real concurrency risk (double-tap the button, two browser tabs,
retried request after a timeout) — the row lock is not optional here the way
it might be in an admin-mediated flow.

```typescript
// Runs inside one DB transaction. Pool/ORM-agnostic pseudocode (works with
// pg, Prisma $transaction + $queryRaw, or Laravel DB::transaction — same shape).

const WITHDRAWAL_FEE_RATE = 0.05;

async function withdraw(studentId: string, requestedAmount: bigint, actorUserId: string) {
  return db.transaction(async (trx) => {
    // 1. Lock the account row FIRST — blocks any concurrent deposit/withdrawal
    //    on the same account until this transaction commits or rolls back.
    const account = await trx.query(
      `SELECT id, balance FROM savings_accounts WHERE student_id = $1 FOR UPDATE`,
      [studentId]
    );
    if (!account) throw new NotFoundError("savings account not found");

    // 2. Compute fee/net from the LOCKED, freshly-read balance — never trust
    //    a balance value the caller sent or that was read before the lock.
    const fee = BigInt(Math.floor(Number(requestedAmount) * WITHDRAWAL_FEE_RATE));
    const netDebit = requestedAmount; // full requested amount leaves the account
    const payout = requestedAmount - fee; // what actually reaches the parent

    if (account.balance < netDebit) {
      throw new InsufficientFundsError();
    }

    const newBalance = account.balance - netDebit;

    // 3. Apply the debit and the CHECK (balance >= 0) is a second line of
    //    defense in case application logic has a bug.
    await trx.query(
      `UPDATE savings_accounts SET balance = $1, updated_at = now() WHERE id = $2`,
      [newBalance, account.id]
    );

    // 4. Append the ledger row — balance_after gives a self-auditing trail
    //    independent of the mutable balance column.
    const txRow = await trx.query(
      `INSERT INTO transactions
         (savings_account_id, type, channel, amount, fee, net_amount, balance_after, actor_user_id)
       VALUES ($1, 'withdrawal', 'manual', $2, $3, $4, $5, $6)
       RETURNING id`,
      [account.id, requestedAmount, fee, -netDebit, newBalance, actorUserId]
    );

    return { transactionId: txRow.id, fee, payout, newBalance };
    // trx commits here, releasing the row lock. Any concurrent withdrawal
    // request that was blocked on FOR UPDATE now reads this updated balance.
  });
}
```

Why `FOR UPDATE` and not an optimistic `WHERE balance = :expected`: two
withdrawal requests hitting the same account within milliseconds (double
click, retried fetch) must be **serialized**, not merely detected-and-retried
— the fee calculation itself depends on reading the true current balance, so
the read and the write must happen inside the same locked window.

---

## 3. Dual Barcode Scanning (camera + hardware scanner)

Both input paths feed one `handleCodeDetected()` function, guarded by a
single in-flight lock so a camera detection and a hardware-scanner burst
landing at the same instant can't both submit.

```javascript
// admin-scan.js — Admin Deposit page
import { Html5Qrcode } from "html5-qrcode";

let isProcessing = false; // shared lock across both input sources

async function handleCodeDetected(code, source) {
  if (isProcessing) return; // ignore anything while a lookup is in flight
  isProcessing = true;
  try {
    const student = await lookupStudent(code); // GET /api/students/lookup?code=...
    onStudentFound(student, source);
  } catch (err) {
    onLookupError(err);
  } finally {
    isProcessing = false;
  }
}

// ---------- 1. Camera scan (html5-qrcode continuous stream) ----------
const qrScanner = new Html5Qrcode("camera-preview");
function startCameraScan() {
  qrScanner.start(
    { facingMode: "environment" },
    { fps: 10, qrbox: 250 },
    (decodedText) => handleCodeDetected(decodedText, "camera")
    // no error callback needed — html5-qrcode calls this continuously on
    // every failed frame decode, which is normal and not worth logging
  );
}
function stopCameraScan() {
  return qrScanner.stop();
}

// ---------- 2. Hardware scanner (keyboard-emulation burst input) ----------
// A physical scanner "types" the barcode near-instantly then sends Enter.
// A human typing the same digits into a focused field takes far longer per
// keystroke, so an inter-keystroke gap threshold tells them apart.
const SCAN_KEYSTROKE_GAP_MS = 50;
let buffer = "";
let lastKeyTime = 0;

function handleHardwareScannerKeydown(e) {
  const now = performance.now();

  // Any pause longer than the threshold means this isn't a scanner burst
  // (or a new burst started) — reset and start collecting again.
  if (now - lastKeyTime > SCAN_KEYSTROKE_GAP_MS) {
    buffer = "";
  }
  lastKeyTime = now;

  if (e.key === "Enter") {
    if (buffer.length > 0) {
      handleCodeDetected(buffer, "hardware");
    }
    buffer = "";
    e.preventDefault(); // stop Enter from submitting a surrounding <form>
    return;
  }

  if (e.key.length === 1) {
    buffer += e.key; // printable character
  }
}

// Attach globally (not just to one input) so the admin doesn't need to click
// into a specific field before scanning — most USB/BT scanners fire into
// whatever has document focus.
document.addEventListener("keydown", handleHardwareScannerKeydown);

// Camera starts on demand (user clicks "Scan with Camera"); hardware
// listener is always-on and passive, so the two never need explicit
// coordination beyond the shared isProcessing lock above.
export { startCameraScan, stopCameraScan };
```

`isProcessing` is the only shared state the two paths need — camera scanning
naturally pauses between frames while a lookup resolves, and the hardware
listener simply drops keystrokes while a lookup is in flight (a scanner
firing a second badge mid-lookup would otherwise interleave with the first
buffer).

---

## 4. REST API Contract

Contract the Vue prototype is being built against — the backend team
implements to this shape. All money fields are integers (IDR, no decimals).
Auth via Bearer token (Sanctum PAT or JWT, backend's choice).

```
POST   /api/auth/login                     { email, password } -> { token, user }
POST   /api/auth/logout
GET    /api/auth/me                        -> current user profile + role

GET    /api/education-levels               -> [{ id, code, name }]
GET    /api/classes?education_level_id=    -> [{ id, name, academic_year }]

GET    /api/students?nisn=&class_id=&level_id=&status=&page=
GET    /api/students/lookup?code=          -> single student by NISN or barcode (scanner/manual lookup)
POST   /api/students                       -> create (yayasan/super_admin)
PATCH  /api/students/:id
DELETE /api/students/:id

GET    /api/parents/:id/children           -> students linked to a parent

GET    /api/savings-accounts/:studentId    -> { balance, student }
GET    /api/savings-accounts/:studentId/transactions?from=&to=&page=

POST   /api/transactions/deposit           { student_id, amount, channel } -> transaction
POST   /api/transactions/withdraw          { student_id, amount } -> { transaction, fee, payout } (parent self-service)

POST   /api/payments/midtrans/charge       { student_id, amount } -> { redirect_url | snap_token }
POST   /api/payments/midtrans/webhook      (Midtrans server callback, not called by frontend)

POST   /api/students/:id/promote           { to_class_id } -> migration record       (naik kelas)
POST   /api/students/:id/transition-level  { to_education_level_id, to_class_id }     (pindah jenjang)
POST   /api/students/:id/transfer-out      { reason }                                 (pindah sekolah)
GET    /api/students/:id/migration-history

GET    /api/reports/savings?period=daily|monthly|yearly|custom&from=&to=&level_id=&class_id=
        -> aggregate + line items, printable

GET    /api/dashboard/summary              -> role-scoped metrics (admin/yayasan/super_admin)
```

Report/dashboard endpoints accept the same `level_id`/`class_id` filters
everywhere so jenjang-based data separation is enforced consistently rather
than each screen inventing its own filter shape.
