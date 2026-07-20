import { fetchStudentById } from "./student.controller.js";
import { SavingsAccount, Transaction } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";

export async function getAccount(req, res) {
  const { studentId } = req.params;
  const student = await fetchStudentById(studentId);
  if (!student) throw new ApiError(404, "Rekening tidak ditemukan");

  res.json({ balance: student.balance, student });
}

export async function getAccountTransactions(req, res) {
  const { studentId } = req.params;
  const acc = await SavingsAccount.findOne({ where: { student_id: studentId } });
  if (!acc) return res.json([]);

  const txs = await Transaction.findAll({
    where: { savings_account_id: acc.id },
    attributes: ["id", "type", "amount", "fee", "balance_after", "created_at"],
    order: [["created_at", "DESC"]],
  });

  const data = txs.map((t) => ({
    id: t.id,
    type: t.type,
    amount: Number(t.amount),
    fee: Number(t.fee),
    balance_after: Number(t.balance_after),
    created_at: t.created_at,
  }));

  res.json(data);
}
