import { QueryTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export async function getSummary(_req, res) {
  const [summary] = await sequelize.query(
    `SELECT
      (SELECT count(*)::int FROM students) AS total_siswa,
      (SELECT COALESCE(SUM(balance), 0)::bigint FROM savings_accounts) AS total_saldo,
      (SELECT COALESCE(SUM(amount), 0)::bigint FROM transactions WHERE type='deposit' AND created_at >= date_trunc('day', now())) AS setoran_hari_ini,
      (SELECT COALESCE(SUM(amount), 0)::bigint FROM transactions WHERE type='withdrawal' AND created_at >= date_trunc('day', now())) AS penarikan_hari_ini`,
    { type: QueryTypes.SELECT }
  );

  res.json({
    total_siswa: Number(summary.total_siswa),
    total_saldo: Number(summary.total_saldo),
    setoran_hari_ini: Number(summary.setoran_hari_ini),
    penarikan_hari_ini: Number(summary.penarikan_hari_ini),
  });
}
