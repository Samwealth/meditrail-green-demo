import { mkdirSync } from "node:fs";
import path from "node:path";
import { demoAdminId, demoInstitutionId, demoPatientId, demoProviderId } from "../runtime";
import { hashPassword } from "./password";

type SqlValue = string | number | null;

export interface Statement {
  all(...params: SqlValue[]): Record<string, unknown>[];
  get(...params: SqlValue[]): Record<string, unknown> | undefined;
  run(...params: SqlValue[]): { changes: number; lastInsertRowid: string | number };
}

export interface Database {
  exec(sql: string): void;
  prepare(sql: string): Statement;
}

let databasePromise: Promise<Database> | null = null;

function databasePath() {
  return process.env.MEDITRAIL_DB_PATH ?? path.join(process.cwd(), "data", "meditrail.db");
}

const schema = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL,
  status TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  provider_id TEXT,
  can_switch_roles INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS login_attempts (
  email TEXT NOT NULL,
  ip TEXT NOT NULL,
  failures INTEGER NOT NULL,
  locked_until INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (email, ip)
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL,
  health_id TEXT NOT NULL,
  phone TEXT NOT NULL,
  location TEXT NOT NULL,
  blood_group TEXT NOT NULL,
  allergies TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS records (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  record_date TEXT NOT NULL,
  source_label TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  proof_reference TEXT,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS permissions (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL,
  grantee_id TEXT NOT NULL,
  purpose TEXT NOT NULL,
  scope TEXT NOT NULL,
  record_ids TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  record_id TEXT,
  action TEXT NOT NULL,
  metadata TEXT NOT NULL,
  proof_reference TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  detail TEXT NOT NULL,
  kind TEXT NOT NULL,
  owner_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS providers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  registration_reference TEXT NOT NULL,
  location TEXT NOT NULL,
  status TEXT NOT NULL,
  applicant_user_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL,
  provider_name TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  purpose TEXT NOT NULL,
  scope TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL,
  institution_name TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  record_date TEXT NOT NULL,
  source_label TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS staff (
  id TEXT PRIMARY KEY,
  institution_id TEXT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);

`;

const indexes = `
CREATE INDEX IF NOT EXISTS idx_records_patient ON records(patient_id);
CREATE INDEX IF NOT EXISTS idx_permissions_patient ON permissions(patient_id);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_record ON audit(record_id);
CREATE INDEX IF NOT EXISTS idx_activities_owner ON activities(owner_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_users_provider ON users(provider_id);
`;

function nextId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function seed(db: Database) {
  const createdAt = new Date().toISOString();
  const expiresIn7Days = new Date(Date.now() + 7 * 86_400_000).toISOString();
  const expiresIn12Days = new Date(Date.now() + 12 * 86_400_000).toISOString();
  const { salt, hash } = hashPassword("demo1234");

  const users: Array<[string, string, string, string, number, string | null]> = [
    [demoPatientId, "David Johnson", "david.demo@example.ng", "patient", 1, null],
    [demoProviderId, "Dr. Amara Okafor", "amara.demo@example.ng", "provider", 1, "prov-1"],
    [demoInstitutionId, "HealthFirst Diagnostics", "ops.demo@healthfirst.ng", "institution", 1, "prov-2"],
    [demoAdminId, "MediTrail Admin", "admin.demo@meditrail.ng", "admin", 1, null],
    ["user-joel", "Joel Miracle", "joelmiracle96@gmail.com", "patient", 1, null],
    ["user-4", "Lakeside Specialist Clinic", "admin.demo@lakeside.ng", "provider", 0, "prov-4"],
  ];
  for (const [id, name, email, role, canSwitch, providerId] of users) {
    db.prepare(
      "INSERT OR IGNORE INTO users (id,name,email,role,status,password_salt,password_hash,provider_id,can_switch_roles,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
    ).run(id, name, email, role, "Active", salt, hash, providerId, canSwitch, createdAt);
    db.prepare("UPDATE users SET provider_id = ?, can_switch_roles = ? WHERE id = ?").run(providerId, canSwitch, id);
  }

  const profiles: Array<[string, string, string, string, string, string, string]> = [
    [demoPatientId, "David Johnson", "MT-NG-000184", "+234 803 000 1842", "Lagos, Nigeria", "O+", "Penicillin"],
    ["user-joel", "Joel Miracle", "MT-NG-000185", "+234 800 000 0000", "Nigeria", "—", "None reported"],
  ];
  for (const [userId, fullName, healthId, phone, location, bloodGroup, allergies] of profiles) {
    db.prepare(
      "INSERT OR IGNORE INTO profiles (id,user_id,full_name,role,health_id,phone,location,blood_group,allergies,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
    ).run(nextId("prof"), userId, fullName, "patient", healthId, phone, location, bloodGroup, allergies, createdAt);
  }

  const records: Array<[string, string, string, string, string, string, string, string | null, string, string]> = [
    ["rec-1", demoPatientId, "Complete Blood Count", "Laboratory", "2026-10-12", "HealthFirst Diagnostics", "demo/private/rec-1.pdf", "DEMO-CBC-DEVNET", "cb64575104666c0990452d073f91baa6cb4a40c532a94cdaa3169891a1c12af5", "verified"],
    ["rec-2", demoPatientId, "General Consultation", "Consultation", "2026-10-03", "Greenfield Medical Centre", "demo/private/rec-2.pdf", "DEMO-CONSULT-DEVNET", "c5564d8479fb03f5fea17db7c9246e2d42608930717cb850f9aef0d0fe956bf3", "verified"],
    ["rec-3", demoPatientId, "Vitamin D Test", "Laboratory", "2026-09-22", "Patient upload", "demo/private/rec-3.pdf", null, "8574b777d1bbeea8abb8776919be68bd8169d8cdd3e5573ac57bfdcc08f31bac", "uploaded"],
    ["rec-4", demoPatientId, "Prescription - Medication", "Prescription", "2026-09-20", "Dr. Amara Okafor", "demo/private/rec-4.pdf", null, "265a6a13c576f23c7eeea13a6df34d1c63c2a00ee8c7f730852dbab4bb2365b6", "pending"],
  ];
  for (const [id, patientId, title, category, recordDate, sourceLabel, storagePath, proofReference, contentHash, status] of records) {
    db.prepare(
      "INSERT OR IGNORE INTO records (id,patient_id,title,category,record_date,source_label,storage_path,content_hash,proof_reference,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
    ).run(id, patientId, title, category, recordDate, sourceLabel, storagePath, contentHash, proofReference, status, createdAt);
  }

  const permissions: Array<[string, string, string, string, string, string[], string]> = [
    ["perm-1", demoPatientId, demoProviderId, "Specialist consultation", "Consultation records", ["rec-2"], expiresIn7Days],
    ["perm-2", demoPatientId, demoInstitutionId, "Follow-up laboratory review", "Laboratory records", ["rec-1", "rec-3"], expiresIn12Days],
  ];
  for (const [id, patientId, granteeId, purpose, scope, recordIds, expiresAt] of permissions) {
    db.prepare(
      "INSERT OR IGNORE INTO permissions (id,patient_id,grantee_id,purpose,scope,record_ids,expires_at,revoked_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
    ).run(id, patientId, granteeId, purpose, scope, JSON.stringify(recordIds), expiresAt, null, createdAt);
  }

  const audit: Array<[string, string, string | null, string, Record<string, unknown>, string | null]> = [
    ["audit-1", demoPatientId, "rec-1", "record_created", { source: "demo seed", source_label: "HealthFirst Diagnostics" }, null],
    ["audit-2", demoPatientId, null, "consent_granted", { grantee: "Dr. Amara Okafor", purpose: "Specialist consultation" }, null],
    ["audit-3", demoPatientId, "rec-2", "integrity_check", { result: "verified" }, "DEMO-CONSULT-DEVNET"],
  ];
  for (const [id, actorId, recordId, action, metadata, proofReference] of audit) {
    db.prepare(
      "INSERT OR IGNORE INTO audit (id,actor_id,record_id,action,metadata,proof_reference,created_at) VALUES (?,?,?,?,?,?,?)",
    ).run(id, actorId, recordId, action, JSON.stringify(metadata), proofReference, createdAt);
  }

  const activities: Array<[string, string, string, string]> = [
    ["act-1", "HealthFirst Diagnostics added Complete Blood Count", "Laboratory · 12 Oct 2026", "provider"],
    ["act-2", "You granted access to Dr. Amara Okafor", "Selected records · 7 day demo permission", "share"],
    ["act-3", "Integrity check passed for General Consultation", "Hash matched the stored fingerprint", "verification"],
    ["act-4", "You uploaded Vitamin D Test", "Patient-uploaded document · 22 Sep 2026", "upload"],
    ["act-5", "Greenfield Medical Centre submitted a record", "Pending verification · demo submission", "institution"],
  ];
  for (const [id, title, detail, kind] of activities) {
    db.prepare(
      "INSERT OR IGNORE INTO activities (id,title,detail,kind,owner_id,created_at) VALUES (?,?,?,?,?,?)",
    ).run(id, title, detail, kind, null, createdAt);
  }

  const providers: Array<[string, string, string, string, string, string, string | null]> = [
    ["prov-1", "Dr. Amara Okafor", "Doctor", "MDCN/DEMO/10482", "Lagos, Nigeria", "Verified", demoProviderId],
    ["prov-2", "HealthFirst Diagnostics", "Laboratory", "LAB/DEMO/2210", "Abuja, Nigeria", "Verified", demoInstitutionId],
    ["prov-3", "Greenfield Medical Centre", "Hospital", "HOSP/DEMO/7741", "Port Harcourt, Nigeria", "Verified", null],
    ["prov-4", "Lakeside Specialist Clinic", "Clinic", "CLINIC/DEMO/3390", "Ibadan, Nigeria", "Pending", "user-4"],
  ];
  for (const [id, name, type, registrationReference, location, status, applicantUserId] of providers) {
    db.prepare(
      "INSERT OR IGNORE INTO providers (id,name,type,registration_reference,location,status,applicant_user_id,created_at) VALUES (?,?,?,?,?,?,?,?)",
    ).run(id, name, type, registrationReference, location, status, applicantUserId, createdAt);
    db.prepare("UPDATE providers SET applicant_user_id = ? WHERE id = ?").run(applicantUserId, id);
  }

  const requests: Array<[string, string, string, string, string, string, string, string]> = [
    ["req-1", "prov-1", "Dr. Amara Okafor", demoPatientId, "David Johnson", "Specialist consultation", "Selected records", "Approved"],
    ["req-2", "prov-2", "HealthFirst Diagnostics", demoPatientId, "David Johnson", "Follow-up laboratory review", "Laboratory records", "Pending"],
    ["req-3", "prov-3", "Greenfield Medical Centre", demoPatientId, "David Johnson", "Care continuity review", "Consultation records", "Pending"],
  ];
  for (const [id, providerId, providerName, patientId, patientName, purpose, scope, status] of requests) {
    db.prepare(
      "INSERT OR IGNORE INTO requests (id,provider_id,provider_name,patient_id,patient_name,purpose,scope,status,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
    ).run(id, providerId, providerName, patientId, patientName, purpose, scope, status, createdAt);
  }

  const submissions: Array<[string, string, string, string, string, string, string, string, string, string, string]> = [
    ["sub-1", "prov-3", "Greenfield Medical Centre", demoPatientId, "David Johnson", "Care Summary", "Consultation", "2026-10-03", "Greenfield Medical Centre", "c5564d8479fb03f5fea17db7c9246e2d42608930717cb850f9aef0d0fe956bf3", "Verified"],
    ["sub-2", "prov-2", "HealthFirst Diagnostics", demoPatientId, "David Johnson", "Lipid Panel", "Laboratory", "2026-11-18", "HealthFirst Diagnostics", "8f6f3f0d0e5d2b1a9c4e7b6d5a3f2e1d0c9b8a7f6e5d4c3b2a1908f7e6d5c4", "Pending verification"],
  ];
  for (const row of submissions) {
    db.prepare(
      "INSERT OR IGNORE INTO submissions (id,institution_id,institution_name,patient_id,patient_name,title,category,record_date,source_label,content_hash,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
    ).run(...row, createdAt);
  }

  const staff: Array<[string, string, string, string, string, string]> = [
    ["staff-1", demoInstitutionId, "Ngozi Eze", "ngozi.demo@healthfirst.ng", "Lab manager", "Active"],
    ["staff-2", demoInstitutionId, "Tunde Bello", "tunde.demo@healthfirst.ng", "Records officer", "Active"],
    ["staff-3", demoInstitutionId, "Ada Nwosu", "ada.demo@healthfirst.ng", "Verifier", "Invited"],
  ];
  for (const [id, institutionId, name, email, role, status] of staff) {
    db.prepare(
      "INSERT OR IGNORE INTO staff (id,institution_id,name,email,role,status,created_at) VALUES (?,?,?,?,?,?,?)",
    ).run(id, institutionId, name, email, role, status, createdAt);
    db.prepare("UPDATE staff SET institution_id = ? WHERE id = ?").run(institutionId, id);
  }
}

async function createDatabase(): Promise<Database> {
  const file = databasePath();
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });

  // @ts-expect-error - node:sqlite types are not shipped with @types/node 20.
  const sqliteModule = await import("node:sqlite");
  const DatabaseSync = (sqliteModule as unknown as { DatabaseSync: new (path: string) => Database }).DatabaseSync;
  const db = new DatabaseSync(file);

  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("PRAGMA busy_timeout = 5000");
  db.exec(schema);
  const userColumns = db.prepare("PRAGMA table_info(users)").all() as Array<{ name: string }>;
  if (!userColumns.some((column) => column.name === "provider_id")) {
    db.exec("ALTER TABLE users ADD COLUMN provider_id TEXT");
  }
  const providerColumns = db.prepare("PRAGMA table_info(providers)").all() as Array<{ name: string }>;
  if (!providerColumns.some((column) => column.name === "applicant_user_id")) {
    db.exec("ALTER TABLE providers ADD COLUMN applicant_user_id TEXT");
  }
  const staffColumns = db.prepare("PRAGMA table_info(staff)").all() as Array<{ name: string }>;
  if (!staffColumns.some((column) => column.name === "institution_id")) {
    db.exec("ALTER TABLE staff ADD COLUMN institution_id TEXT");
  }
  db.exec(indexes);
  transactionSync(db, seed);

  return db;
}

function transactionSync<T>(db: Database, fn: (db: Database) => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const value = fn(db);
    db.exec("COMMIT");
    return value;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export async function getDb(): Promise<Database> {
  if (!databasePromise) databasePromise = createDatabase();
  return databasePromise;
}

export async function all<T extends Record<string, unknown> = Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = [],
): Promise<T[]> {
  const db = await getDb();
  return db.prepare(sql).all(...params) as unknown as T[];
}

export async function one<T extends Record<string, unknown> = Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = [],
): Promise<T | null> {
  const db = await getDb();
  return (db.prepare(sql).get(...params) as unknown as T) ?? null;
}

export async function run(sql: string, params: SqlValue[] = []): Promise<number> {
  const db = await getDb();
  return db.prepare(sql).run(...params).changes;
}

export async function transaction<T>(fn: (db: Database) => T): Promise<T> {
  const db = await getDb();
  return transactionSync(db, fn);
}
