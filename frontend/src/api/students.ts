import { api } from "./client";
import type { Paginated, Student } from "./types";

export const lookupStudent = (code: string) =>
  api.get<Student>(`/students/lookup?code=${encodeURIComponent(code)}`);

export const searchStudents = (params: Record<string, string> = {}) =>
  api.get<Paginated<Student>>(`/students?${new URLSearchParams(params)}`);

export const childrenOf = (parentId: string) =>
  api.get<Student[]>(`/parents/${parentId}/children`);
