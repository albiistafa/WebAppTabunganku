export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
}

export type UserRole = "parent" | "admin_tabungan" | "yayasan" | "super_admin";

export interface User {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone?: string;
}

export interface EducationLevel {
  id: string;
  code: string;
  name: string;
}

export interface SchoolClass {
  id: string;
  education_level_id: string;
  name: string;
  academic_year: string;
}

export interface Student {
  id: string;
  nisn: string;
  barcode_value: string;
  name: string;
  education_level_id: string;
  class_id: string | null;
  status: "active" | "transferred" | "graduated" | "inactive";
  balance: number;
  parent_user_id?: string | null;
}

export interface Transaction {
  id: string;
  type: "deposit" | "withdrawal";
  channel: "manual" | "barcode" | "gateway";
  amount: number;
  fee: number;
  balance_after: number;
  created_at: string;
}

export interface MigrationRecord {
  id: string;
  student_id: string;
  migration_type: "promotion" | "level_transition" | "school_transfer";
  from_education_level_id: string | null;
  to_education_level_id: string | null;
  from_class_id: string | null;
  to_class_id: string | null;
  reason: string | null;
  created_at: string;
}

export interface SavingsReport {
  total_deposit: number;
  total_withdrawal: number;
  total_fee: number;
  count: number;
  items: Transaction[];
}
