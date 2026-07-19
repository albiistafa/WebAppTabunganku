import { api } from "./client";
import type { SavingsReport } from "./types";

export const savingsReport = (params: Record<string, string>) =>
  api.get<SavingsReport>(`/reports/savings?${new URLSearchParams(params)}`);
