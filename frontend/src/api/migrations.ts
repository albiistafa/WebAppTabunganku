import { api } from "./client";
import type { MigrationRecord, Student } from "./types";

export const promoteStudent = (studentId: string, toClassId: string) =>
  api.post<Student>(`/students/${studentId}/promote`, { to_class_id: toClassId });

export const transitionLevel = (studentId: string, toLevelId: string, toClassId: string) =>
  api.post<Student>(`/students/${studentId}/transition-level`, {
    to_education_level_id: toLevelId,
    to_class_id: toClassId,
  });

export const transferOut = (studentId: string, reason: string) =>
  api.post<Student>(`/students/${studentId}/transfer-out`, { reason });

export const migrationHistory = (studentId: string) =>
  api.get<MigrationRecord[]>(`/students/${studentId}/migration-history`);
