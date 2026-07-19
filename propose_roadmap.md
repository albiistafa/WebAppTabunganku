# Development Roadmap

Each phase ends with a validation checklist — don't start the next phase
until its predecessor's checklist is fully checked. Phases 1–2 can proceed
without a backend (contract-first); phases 3–6 need either the real backend
or a contract-matching mock server.

## Phase 1 — Database Schema, API Contract & RBAC

- Finalize the schema in [propose_claude.md](propose_claude.md) with the backend team (they may adjust engine-specific details, e.g. Postgres ENUM vs MySQL).
- Freeze the REST API contract (endpoints + request/response shapes) — this is what unblocks Phase 2 to start without waiting on real backend work.
- Define the four roles' permissions matrix: what each of parent/admin_tabungan/yayasan/super_admin can read/write per endpoint.

**Checklist**
- [ ] Every table referenced in the spec exists: `education_levels`, `classes`, `users`, `parents`, `students`, `student_parent`, `savings_accounts`, `transactions`, `student_migration_history`.
- [ ] Every currency column is `BIGINT`, never `FLOAT`/`DECIMAL`.
- [ ] Every FK column has a supporting index; `nisn` and `barcode_value` on `students` are indexed and unique.
- [ ] `student_migration_history` has no UPDATE/DELETE path in the contract — insert-only.
- [ ] Role → endpoint permission matrix reviewed and signed off by the backend team.

## Phase 2 — Vue Prototype Shell, Auth & Dashboards

- Scaffold Vite + Vue 3 + TS + Pinia + Router + Tailwind per [propose_techstack.md](propose_techstack.md).
- Build the `api/` client layer against the frozen contract (real backend or a contract-matching mock/JSON server — never inline mock data inside components).
- Login flow + role-scoped route guards.
- Role-scoped dashboards: parent (children + balances), admin_tabungan (today's transaction stats), yayasan/super_admin (master metrics).

**Checklist**
- [ ] No component contains hardcoded student/transaction data — everything flows through `api/`.
- [ ] All four roles land on a distinct, correctly-scoped dashboard after login.
- [ ] A logged-in parent cannot navigate to an admin/yayasan-only route (guard redirects, not just hidden nav links).

## Phase 3 — Barcode Scanning UI

- Implement the dual scanning module from [propose_claude.md](propose_claude.md) (camera via html5-qrcode + hardware keystroke-burst listener) behind the shared `isProcessing` lock.
- Wire it into the Admin Deposit screen's lookup field.

**Checklist**
- [ ] Camera scan and hardware scanner both resolve to the same `handleCodeDetected` path.
- [ ] Rapid double-scan (same code twice within the lock window) produces exactly one lookup, not two.
- [ ] Manual typing in the lookup field still works (fallback when no scanner is available).

## Phase 4 — Financial Transactions & 5% Withdrawal Fee

- Manual/barcode deposit flow (admin-side).
- Parent self-service withdrawal flow, fee calculation and row-locking as specified in [propose_claude.md](propose_claude.md) (backend-side; frontend just calls `/api/transactions/withdraw` and renders `{ fee, payout }` from the response — never compute the fee in the frontend).
- Receipt printing after a manual deposit (browser print view, not a PDF service).

**Checklist**
- [ ] Withdrawal response always includes `fee` and `payout`, and `payout + fee == amount` in every test case.
- [ ] Two concurrent withdrawal requests against the same account (simulate with parallel requests) never both succeed if the second would overdraw.
- [ ] Deposit produces a printable receipt with student name, amount, new balance, timestamp.

## Phase 5 — Migration Flows (Naik Kelas, Pindah Jenjang, Pindah Sekolah)

- Class promotion: bulk "advance all students in class X to class Y" plus per-student override.
- Level transition: change `education_level_id` + `class_id`, e.g. MI graduate → MTS.
- School transfer: mark `status = transferred`, capture reason, freeze further transactions on that account.

**Checklist**
- [ ] Every migration action writes a `student_migration_history` row before the student record changes.
- [ ] A transferred student's savings account still shows historical transactions (read-only), but rejects new deposit/withdrawal calls.
- [ ] Bulk promotion is transactional — a failure partway through doesn't leave half a class promoted.

## Phase 6 — Reporting, Payment Gateway & Notifications

- Midtrans integration for online top-up (Snap/redirect flow).
- Fonnte (or equivalent) WhatsApp notification on successful deposit, email as fallback channel.
- Reports filtered by daily/monthly/yearly/custom range, scoped by jenjang/class, printable.

**Checklist**
- [ ] Midtrans webhook creates the deposit transaction idempotently (`gateway_reference` uniqueness prevents double-crediting on webhook retry).
- [ ] Notification failure (Fonnte/email API down) does not block or roll back the deposit transaction itself — it's queued/retried separately.
- [ ] Report totals for a given period match the sum of `transactions` rows in that period, cross-checked against `savings_accounts.balance`.

## Phase 7 — Handoff Package

- Package the frozen API contract, schema DDL, and Postman/HTTP-file collection for the backend team.
- Document any contract deltas discovered during frontend building (edge cases the original spec didn't cover).

**Checklist**
- [ ] Contract doc and actual frontend `api/` calls have zero mismatches (endpoint, method, payload shape).
- [ ] Backend team has a runnable schema migration file, not just the markdown DDL.
