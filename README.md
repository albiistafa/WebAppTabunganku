# Tabunganku — School Savings Web App

Multi-level Islamic school savings system (KBM/TK/MI/MTS/MA). Vue 3 frontend,
Express + PostgreSQL backend.

## Run the demo (Docker)

One command brings up the whole stack (database + API + web):

```bash
docker compose up -d --build
```

Then open **http://localhost:8080**.

Demo logins (password `password`):

| Role          | Email                   |
| ------------- | ----------------------- |
| Super Admin   | superadmin@sekolah.id   |
| Yayasan       | yayasan@sekolah.id      |
| Admin Tabungan| admin@sekolah.id        |
| Orang Tua     | parent@sekolah.id       |

Stop it: `docker compose down` · Reset all data: `docker compose down -v`

The web container (nginx) serves the built frontend and proxies `/api/*` to the
backend, so it's all one origin — no CORS, no ports to configure. The database
is seeded automatically on first start (only if empty).

### Optional: real Midtrans sandbox payments

Left unconfigured, online top-up runs in **simulated** mode and everything else
works. For the real Midtrans Snap popup, copy `.env.example` to `.env`, fill in
your sandbox keys, and rebuild (`docker compose up -d --build`). The payment
webhook needs a public URL (e.g. an ngrok tunnel) — see `backend/README.md`.

## Development (without Docker)

- Frontend: `cd frontend && npm install && npm run dev` (uses a built-in
  localStorage mock backend unless `VITE_API_URL` is set).
- Backend: see [backend/README.md](backend/README.md).
