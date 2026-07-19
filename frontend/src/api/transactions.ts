import { api } from "./client";
import type { Transaction } from "./types";

export const depositForStudent = (studentId: string, amount: number, channel: "manual" | "barcode" | "gateway") =>
  api.post<Transaction>("/transactions/deposit", { student_id: studentId, amount, channel });

export const withdrawForStudent = (studentId: string, amount: number) =>
  api.post<Transaction & { fee: number; payout: number }>("/transactions/withdraw", {
    student_id: studentId,
    amount,
  });

export const transactionHistory = (studentId: string) =>
  api.get<Transaction[]>(`/savings-accounts/${studentId}/transactions`);
