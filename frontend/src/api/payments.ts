import { api } from "./client";

export const chargeMidtrans = (studentId: string, amount: number) =>
  api.post<{ snap_token: string; order_id: string }>("/payments/midtrans/charge", {
    student_id: studentId,
    amount,
  });
