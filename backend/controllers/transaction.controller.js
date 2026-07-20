import { sequelize, SavingsAccount, Transaction, StudentParent } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";

const FEE_RATE = 0.05;
const posInt = (v) => (Number.isInteger(v) && v > 0 ? v : null);

export async function deposit(req, res) {
  const amount = posInt(req.body.amount);
  if (!amount) throw new ApiError(400, "Jumlah tidak valid");
  const channel = ["manual", "barcode", "gateway"].includes(req.body.channel) ? req.body.channel : "manual";

  const out = await sequelize.transaction(async (t) => {
    const acc = await SavingsAccount.findOne({
      where: { student_id: req.body.student_id },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!acc) throw new ApiError(404, "Rekening tidak ditemukan");

    const newBal = Number(acc.balance) + amount;
    acc.balance = newBal;
    await acc.save({ transaction: t });

    const txRecord = await Transaction.create(
      {
        savings_account_id: acc.id,
        type: "deposit",
        channel,
        amount,
        fee: 0,
        balance_after: newBal,
        actor_user_id: req.user.id,
      },
      { transaction: t }
    );

    return {
      id: txRecord.id,
      type: txRecord.type,
      amount: Number(txRecord.amount),
      fee: Number(txRecord.fee),
      balance_after: Number(txRecord.balance_after),
      created_at: txRecord.created_at,
    };
  });

  res.json(out);
}

export async function withdraw(req, res) {
  const amount = posInt(req.body.amount);
  if (!amount) throw new ApiError(400, "Jumlah tidak valid");

  if (req.user.role === "parent") {
    const owns = await StudentParent.findOne({
      where: { student_id: req.body.student_id, parent_user_id: req.user.id },
    });
    if (!owns) throw new ApiError(403, "Bukan anak Anda");
  }

  const out = await sequelize.transaction(async (t) => {
    const acc = await SavingsAccount.findOne({
      where: { student_id: req.body.student_id },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!acc) throw new ApiError(404, "Rekening tidak ditemukan");

    const currentBal = Number(acc.balance);
    if (currentBal < amount) throw new ApiError(400, "Saldo tidak mencukupi");

    const fee = Math.floor(amount * FEE_RATE);
    const newBal = currentBal - amount;
    acc.balance = newBal;
    await acc.save({ transaction: t });

    const txRecord = await Transaction.create(
      {
        savings_account_id: acc.id,
        type: "withdrawal",
        channel: "manual",
        amount,
        fee,
        balance_after: newBal,
        actor_user_id: req.user.id,
      },
      { transaction: t }
    );

    return {
      id: txRecord.id,
      type: txRecord.type,
      amount: Number(txRecord.amount),
      fee,
      balance_after: Number(txRecord.balance_after),
      created_at: txRecord.created_at,
      payout: amount - fee,
    };
  });

  res.json(out);
}
