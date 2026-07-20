import { QueryTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const intOrNull = (v) => (v === undefined || v === "" || v === null ? null : Number(v));

export async function getSavingsReport(req, res) {
  const from = req.query.from || null;
  const to = req.query.to || null;
  const levelId = intOrNull(req.query.level_id);
  const classId = intOrNull(req.query.class_id);

  const page = Math.max(1, Number(req.query.page ?? 1));
  const perPage = Math.max(1, Number(req.query.per_page ?? 10));
  const offset = (page - 1) * perPage;

  const params = [from, to, levelId, classId];
  const clause = `FROM transactions t
    JOIN savings_accounts a ON a.id = t.savings_account_id
    JOIN students s ON s.id = a.student_id
    WHERE ($1::timestamptz IS NULL OR t.created_at >= $1)
      AND ($2::timestamptz IS NULL OR t.created_at <= $2)
      AND ($3::int IS NULL OR s.education_level_id = $3)
      AND ($4::bigint IS NULL OR s.class_id = $4)`;

  const [agg] = await sequelize.query(
    `SELECT
      COALESCE(SUM(amount) FILTER (WHERE type='deposit'), 0)::bigint AS total_deposit,
      COALESCE(SUM(amount) FILTER (WHERE type='withdrawal'), 0)::bigint AS total_withdrawal,
      COALESCE(SUM(fee), 0)::bigint AS total_fee,
      count(*)::int AS count
      ${clause}`,
    { bind: params, type: QueryTypes.SELECT }
  );

  const rawItems = await sequelize.query(
    `SELECT t.id, t.type, t.amount, t.fee, t.balance_after, t.created_at
      ${clause}
      ORDER BY t.created_at DESC
      LIMIT ${perPage} OFFSET ${offset}`,
    { bind: params, type: QueryTypes.SELECT }
  );

  const items = rawItems.map((t) => ({
    id: t.id,
    type: t.type,
    amount: Number(t.amount),
    fee: Number(t.fee),
    balance_after: Number(t.balance_after),
    created_at: t.created_at,
  }));

  res.json({
    total_deposit: Number(agg.total_deposit),
    total_withdrawal: Number(agg.total_withdrawal),
    total_fee: Number(agg.total_fee),
    count: Number(agg.count),
    page,
    per_page: perPage,
    items,
  });
}
