-- Hospital Management System schema (PostgreSQL)

CREATE TABLE departments (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- case-insensitive unique name
CREATE UNIQUE INDEX uq_departments_name ON departments (lower(name));

CREATE TABLE doctors (
  id               SERIAL PRIMARY KEY,
  name             VARCHAR(100) NOT NULL,
  department_id    INT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  specialisation   VARCHAR(100) NOT NULL,
  phone            VARCHAR(20)  NOT NULL,
  email            VARCHAR(150) NOT NULL,
  consultation_fee NUMERIC(10,2) NOT NULL CHECK (consultation_fee >= 0),
  available_days   TEXT[] NOT NULL
                   CHECK (cardinality(available_days) > 0
                          AND available_days <@ ARRAY['Mon','Tue','Wed','Thu','Fri','Sat','Sun']),
  status           VARCHAR(10) NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_doctors_email UNIQUE (email)
);
CREATE INDEX idx_doctors_department_status ON doctors (department_id, status);

CREATE SEQUENCE patient_code_seq;
CREATE TABLE patients (
  id                SERIAL PRIMARY KEY,
  patient_code      VARCHAR(12) NOT NULL UNIQUE
                    DEFAULT ('PAT-' || lpad(nextval('patient_code_seq')::text, 4, '0')),
  name              VARCHAR(100) NOT NULL,
  gender            VARCHAR(10) NOT NULL CHECK (gender IN ('Male','Female','Other')),
  date_of_birth     DATE NOT NULL CHECK (date_of_birth <= CURRENT_DATE),
  phone             VARCHAR(20) NOT NULL,
  email             VARCHAR(150),
  address           TEXT NOT NULL,
  blood_group       VARCHAR(3) NOT NULL CHECK (blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  emergency_contact VARCHAR(20) NOT NULL,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,   -- soft delete flag
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_patients_name  ON patients (lower(name));
CREATE INDEX idx_patients_phone ON patients (phone);

CREATE TABLE appointments (
  id               SERIAL PRIMARY KEY,
  patient_id       INT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  doctor_id        INT NOT NULL REFERENCES doctors(id)  ON DELETE RESTRICT,
  appointment_date DATE NOT NULL,
  time_slot        VARCHAR(5) NOT NULL CHECK (time_slot ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  reason           VARCHAR(255) NOT NULL,
  status           VARCHAR(10) NOT NULL DEFAULT 'scheduled'
                   CHECK (status IN ('scheduled','completed','cancelled')),
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Double-booking guard: one non-cancelled appointment per doctor/date/slot
CREATE UNIQUE INDEX uq_doctor_slot_active
  ON appointments (doctor_id, appointment_date, time_slot)
  WHERE status <> 'cancelled';
CREATE INDEX idx_appt_date    ON appointments (appointment_date);
CREATE INDEX idx_appt_patient ON appointments (patient_id);
