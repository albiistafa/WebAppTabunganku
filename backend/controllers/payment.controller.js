import crypto from "node:crypto";
import { sequelize, SavingsAccount, Transaction } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";

const posInt = (v) => (Number.isInteger(v) && v > 0 ? v : null);

export async function chargeMidtrans(req, res) {
  const amount = posInt(req.body.amount);
  if (!amount) throw new ApiError(400, "Jumlah tidak valid");

  const order_id = `TBK-${req.body.student_id}-${Date.now()}`;
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) {
    return res.json({ snap_token: `mock-snap-${order_id}`, order_id });
  }

  const base = process.env.MIDTRANS_IS_PRODUCTION === "true" ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com";
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    Authorization: "Basic " + Buffer.from(key + ":").toString("base64"),
  };
  if (process.env.MIDTRANS_NOTIFICATION_URL) {
    headers["X-Override-Notification"] = process.env.MIDTRANS_NOTIFICATION_URL;
  }

  const r = await fetch(`${base}/snap/v1/transactions`, {
    method: "POST",
    headers,
    body: JSON.stringify({ transaction_details: { order_id, gross_amount: amount } }),
  });

  if (!r.ok) throw new ApiError(502, "Gagal membuat transaksi Midtrans");
  const data = await r.json();
  res.json({ snap_token: data.token, order_id });
}

export async function webhookMidtrans(req, res) {
  const { order_id, status_code, gross_amount, signature_key, transaction_status } = req.body;
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (key) {
    const expected = crypto
      .createHash("sha512")
      .update(order_id + status_code + gross_amount + key)
      .digest("hex");
    if (expected !== signature_key) throw new ApiError(403, "Signature tidak valid");
  }

  if (["settlement", "capture"].includes(transaction_status)) {
    const studentId = order_id.split("-")[1];
    const amount = Math.round(Number(gross_amount));

    await sequelize.transaction(async (t) => {
      const existing = await Transaction.findOne({
        where: { gateway_reference: order_id },
        transaction: t,
      });
      if (existing) return;

      const acc = await SavingsAccount.findOne({
        where: { student_id: studentId },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!acc) return;

      const newBal = Number(acc.balance) + amount;
      acc.balance = newBal;
      await acc.save({ transaction: t });

      await Transaction.create(
        {
          savings_account_id: acc.id,
          type: "deposit",
          channel: "gateway",
          amount,
          fee: 0,
          balance_after: newBal,
          gateway_reference: order_id,
        },
        { transaction: t }
      );
    });
  }

  res.json({ ok: true });
}
