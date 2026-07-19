-- Tabunganku schema (PostgreSQL). Money is BIGINT (rupiah, no decimals).
-- Drop-and-recreate so `npm run setup` is idempotent.
DROP TABLE IF EXISTS student_migration_history, transactions, savings_accounts,
  student_parent, students, classes, education_levels, system_logs, users CASCADE;
DROP TYPE IF EXISTS user_role, student_status, transaction_type, transaction_channel, migration_type CASCADE;

CREATE TYPE user_role AS ENUM ('parent', 'admin_tabungan', 'yayasan', 'super_admin');
CREATE TYPE student_status AS ENUM ('active', 'transferred', 'graduated', 'inactive');
CREATE TYPE transaction_type AS ENUM ('deposit', 'withdrawal');
CREATE TYPE transaction_channel AS ENUM ('manual', 'barcode', 'gateway');
CREATE TYPE migration_type AS ENUM ('promotion', 'level_transition', 'school_transfer');

CREATE TABLE education_levels (
  id         SMALLSERIAL PRIMARY KEY,
  code       VARCHAR(10) NOT NULL UNIQUE,
  name       VARCHAR(100) NOT NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE classes (
  id                 BIGSERIAL PRIMARY KEY,
  education_level_id SMALLINT NOT NULL REFERENCES education_levels(id),
  name               VARCHAR(50) NOT NULL,
  academic_year      VARCHAR(9) NOT NULL
);
CREATE INDEX idx_classes_level ON classes(education_level_id);

CREATE TABLE users (
  id            BIGSERIAL PRIMARY KEY,
  role          user_role NOT NULL,
  name          VARCHAR(150) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  phone         VARCHAR(20),
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE students (
  id                 BIGSERIAL PRIMARY KEY,
  nisn               VARCHAR(20) NOT NULL UNIQUE,
  barcode_value      VARCHAR(64) NOT NULL UNIQUE,
  name               VARCHAR(150) NOT NULL,
  education_level_id SMALLINT NOT NULL REFERENCES education_levels(id),
  class_id           BIGINT REFERENCES classes(id),
  status             student_status NOT NULL DEFAULT 'active',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_students_nisn ON students(nisn);
CREATE INDEX idx_students_barcode ON students(barcode_value);
CREATE INDEX idx_students_level ON students(education_level_id);
CREATE INDEX idx_students_class ON students(class_id);

-- ponytail: parents are just users with role='parent'; no separate profile
-- table since the frontend never uses parent-specific fields (nik, etc.).
CREATE TABLE student_parent (
  student_id     BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  parent_user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (student_id, parent_user_id)
);
CREATE INDEX idx_student_parent_parent ON student_parent(parent_user_id);

CREATE TABLE savings_accounts (
  id         BIGSERIAL PRIMARY KEY,
  student_id BIGINT NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
  balance    BIGINT NOT NULL DEFAULT 0 CHECK (balance >= 0)
);

CREATE TABLE transactions (
  id                 BIGSERIAL PRIMARY KEY,
  savings_account_id BIGINT NOT NULL REFERENCES savings_accounts(id),
  type               transaction_type NOT NULL,
  channel            transaction_channel NOT NULL,
  amount             BIGINT NOT NULL CHECK (amount > 0),
  fee                BIGINT NOT NULL DEFAULT 0 CHECK (fee >= 0),
  balance_after      BIGINT NOT NULL,
  actor_user_id      BIGINT REFERENCES users(id),
  gateway_reference  VARCHAR(100),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tx_account_date ON transactions(savings_account_id, created_at DESC);
CREATE INDEX idx_tx_date ON transactions(created_at);
-- idempotency for Midtrans webhook retries
CREATE UNIQUE INDEX idx_tx_gateway ON transactions(gateway_reference) WHERE gateway_reference IS NOT NULL;

CREATE TABLE student_migration_history (
  id                      BIGSERIAL PRIMARY KEY,
  student_id              BIGINT NOT NULL REFERENCES students(id),
  migration_type          migration_type NOT NULL,
  from_education_level_id SMALLINT REFERENCES education_levels(id),
  to_education_level_id   SMALLINT REFERENCES education_levels(id),
  from_class_id           BIGINT,
  to_class_id             BIGINT,
  reason                  TEXT,
  actor_user_id           BIGINT REFERENCES users(id),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_migration_student ON student_migration_history(student_id, created_at DESC);

CREATE TABLE system_logs (
  id         BIGSERIAL PRIMARY KEY,
  message    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
