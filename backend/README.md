# Tabunganku Backend (Express + PostgreSQL)

Implements the API contract the frontend already codes against (see
`../frontend/src/api/mock.ts`). The frontend switches from its localStorage
mock to this API by setting `VITE_API_URL=http://localhost:8000` in
`frontend/.env` (routes are served at the root, not under `/api`) — nothing
else changes.

## Run

```bash
cp .env.example .env          # edit DATABASE_URL if needed
npm install
createdb tabunganku           # or use the docker one-liner below
npm run setup                 # runs schema.sql + seeds demo data
npm start                     # http://localhost:8000
npm run smoke                 # money-path self-check (API must be running)
```

Postgres via Docker:

```bash
docker run -d --name tabunganku-pg -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=tabunganku -p 5432:5432 postgres:16
```

Demo logins (password `password`): `superadmin@` / `yayasan@` / `admin@` / `parent@sekolah.id`.

## Notes

- Money is `BIGINT` (rupiah, no decimals). Withdrawals lock the account row
  with `SELECT ... FOR UPDATE` and deduct a 5% fee inside one transaction.
- Midtrans: set `MIDTRANS_SERVER_KEY` to mint real Snap tokens; the
  `/payments/midtrans/webhook` credits the deposit idempotently. Left blank →
  `/charge` returns a mock token so the simulated flow still works.
- Roles are enforced server-side (JWT + role middleware), not just in the UI.
