import { randomBytes } from "node:crypto";
import type {
  AccessRequest,
  Activity,
  AppState,
  AuditEvent,
  Permission,
  Profile,
  Provider,
  RecordItem,
  RecordStatus,
  Role,
  StaffMember,
  Submission,
  UserAccount,
  VerifyResult,
} from "../types";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  hashSessionToken,
  type Session,
} from "./auth";
import { getDb, transaction, type Database } from "./db";
import { HttpError } from "./http";
import { hashPassword, verifyPassword } from "./password";
import {
  PERMISSION_SCOPES,
  RECORD_CATEGORIES,
  emailAddress,
  integer,
  isoDate,
  oneOf,
  optionalText,
  password as validPassword,
  safeStoragePath,
  sha256Hash,
  stringArray,
  text,
} from "./validation";

export interface ActionResult {
  message?: string;
  error?: string;
  cookie?: { name: string; value: string; maxAge: number };
  clearCookie?: boolean;
  _session?: Session;
  [key: string]: unknown;
}

export interface DispatchOptions {
  ip?: string;
}

const ROLES: Role[] = ["patient", "provider", "institution", "admin"];
function now() {
  return new Date().toISOString();
}

function id(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`;
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function actorName(session: Session) {
  if (session.user.providerId && (session.user.role === "provider" || session.user.role === "institution")) {
    return session.user.providerName ?? session.user.name;
  }
  return session.user.name;
}

// Authorization always uses the account role, never the workspace selected by
// the seeded demo role switcher. The switched role only changes the UI view.
function requireRole(session: Session, roles: Role[]) {
  if (!roles.includes(session.user.role)) {
    throw new HttpError(403, "This account cannot perform that action.");
  }
}

function addAudit(
  db: Database,
  actorId: string,
  recordId: string | null,
  action: string,
  metadata: Record<string, unknown>,
  proofReference: string | null = null,
) {
  db.prepare(
    "INSERT INTO audit (id,actor_id,record_id,action,metadata,proof_reference,created_at) VALUES (?,?,?,?,?,?,?)",
  ).run(id("audit"), actorId, recordId, action, JSON.stringify(metadata), proofReference, now());
}

function addActivity(db: Database, title: string, detail: string, kind: Activity["kind"], ownerId: string | null = null) {
  db.prepare(
    "INSERT INTO activities (id,title,detail,kind,owner_id,created_at) VALUES (?,?,?,?,?,?)",
  ).run(id("act"), title, detail, kind, ownerId, now());
}

function createSession(db: Database, userId: string, role: Role) {
  const token = randomBytes(32).toString("base64url");
  db.prepare(
    "INSERT INTO sessions (token_hash,user_id,role,expires_at,created_at) VALUES (?,?,?,?,?)",
  ).run(hashSessionToken(token), userId, role, Date.now() + SESSION_MAX_AGE * 1000, now());
  return token;
}

function sessionCookie(token: string) {
  return { name: SESSION_COOKIE, value: token, maxAge: SESSION_MAX_AGE };
}

function sessionForUser(db: Database, user: Record<string, unknown>, role: Role, token: string): Session {
  const providerId = user.provider_id ? String(user.provider_id) : null;
  const provider = providerId
    ? (db.prepare("SELECT name FROM providers WHERE id = ? LIMIT 1").get(providerId) as Record<string, unknown> | undefined)
    : undefined;
  return {
    tokenHash: hashSessionToken(token),
    userId: String(user.id),
    role,
    expiresAt: Date.now() + SESSION_MAX_AGE * 1000,
    user: {
      id: String(user.id),
      name: String(user.name),
      email: String(user.email),
      role: String(user.role) as Role,
      status: String(user.status),
      canSwitchRoles: Number(user.can_switch_roles ?? 0) === 1,
      providerId,
      providerName: provider ? String(provider.name) : null,
    },
  };
}

function findProviderForActor(db: Database, session: Session) {
  if (!session.user.providerId) return null;
  if (session.user.role !== "provider" && session.user.role !== "institution") return null;
  return db.prepare("SELECT * FROM providers WHERE id = ? LIMIT 1").get(session.user.providerId) ?? null;
}

function requireVerifiedProvider(db: Database, session: Session) {
  requireRole(session, ["provider", "institution"]);
  const provider = findProviderForActor(db, session);
  if (!provider || String(provider.status) !== "Verified") {
    throw new HttpError(403, "A verified provider profile is linked to this account.");
  }
  return provider;
}

function providerUser(db: Database, providerId: string) {
  return (
    db
      .prepare("SELECT * FROM users WHERE provider_id = ? AND role IN ('provider','institution') LIMIT 1")
      .get(providerId) ?? null
  );
}

function findPatient(db: Database, patientId: string) {
  const patient = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'patient' LIMIT 1").get(patientId);
  if (!patient || String(patient.status) !== "Active") return null;
  return patient;
}

function requireShareableGrantee(db: Database, granteeId: string) {
  const user = db
    .prepare("SELECT * FROM users WHERE id = ? AND role IN ('provider','institution') LIMIT 1")
    .get(granteeId);
  if (!user || String(user.status) !== "Active" || !user.provider_id) {
    throw new HttpError(400, "Select a verified provider or institution account.");
  }
  const provider = db.prepare("SELECT status FROM providers WHERE id = ? LIMIT 1").get(String(user.provider_id));
  if (!provider || String(provider.status) !== "Verified") {
    throw new HttpError(400, "Select a verified provider or institution account.");
  }
  return user;
}

function activeConsent(db: Database, session: Session, patientId: string) {
  const provider = findProviderForActor(db, session);
  const granteeIds = [session.userId];
  if (provider && String(provider.status) === "Verified") granteeIds.push(String(provider.id));
  const placeholders = granteeIds.map(() => "?").join(",");
  return (
    db
      .prepare(
        `SELECT * FROM permissions
         WHERE patient_id = ?
           AND grantee_id IN (${placeholders})
           AND revoked_at IS NULL
           AND expires_at > ?
         ORDER BY created_at DESC LIMIT 1`,
      )
      .get(patientId, ...granteeIds, now()) ?? null
  );
}

function consentAllowsRecord(permission: Record<string, unknown> | Permission, recordId: string, category: string) {
  const scope = String(permission.scope);
  if (scope === "All records") return true;
  if (scope === "Laboratory records") return category === "Laboratory";
  if (scope === "Consultation records") return category === "Consultation";
  const recordIds = "record_ids" in permission
    ? parseJson<string[]>(permission.record_ids, [])
    : (permission as Permission).recordIds;
  return recordIds.includes(recordId);
}

function assertCanViewRecord(db: Database, session: Session, recordId: string) {
  const row = db.prepare("SELECT * FROM records WHERE id = ?").get(recordId);
  if (!row) throw new HttpError(404, "Record not found.");
  if (session.user.role === "admin") return row;
  if (String(row.patient_id) === session.userId) return row;

  if (session.user.role === "provider" || session.user.role === "institution") {
    requireVerifiedProvider(db, session);
    const consent = activeConsent(db, session, String(row.patient_id));
    if (consent && consentAllowsRecord(consent, recordId, String(row.category))) return row;
  }

  throw new HttpError(403, "You do not have access to this record.");
}

function assertCanWritePatient(db: Database, session: Session, patientId: string, category: string) {
  requireRole(session, ["provider", "institution"]);
  requireVerifiedProvider(db, session);
  const patient = findPatient(db, patientId);
  if (!patient) throw new HttpError(400, "Select a valid patient.");

  const consent = activeConsent(db, session, patientId);
  if (!consent || !consentAllowsRecord(consent, "new-record", category)) {
    throw new HttpError(403, "No active consent allows this record type for this patient.");
  }
  return patient;
}

function insertRecord(
  db: Database,
  input: {
    patientId: string;
    title: string;
    category: string;
    recordDate: string;
    sourceLabel: string;
    storagePath: string;
    contentHash: string;
    status: RecordStatus;
  },
) {
  const record: RecordItem = {
    id: id("rec"),
    patientId: input.patientId,
    title: input.title,
    category: input.category,
    recordDate: input.recordDate,
    sourceLabel: input.sourceLabel,
    storagePath: input.storagePath,
    contentHash: input.contentHash,
    proofReference: null,
    status: input.status,
    createdAt: now(),
  };
  db.prepare(
    `INSERT INTO records (id,patient_id,title,category,record_date,source_label,storage_path,content_hash,proof_reference,status,created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
  ).run(
    record.id,
    record.patientId,
    record.title,
    record.category,
    record.recordDate,
    record.sourceLabel,
    record.storagePath,
    record.contentHash,
    null,
    record.status,
    record.createdAt,
  );
  return record;
}

function insertPermission(
  db: Database,
  input: { patientId: string; granteeId: string; purpose: string; scope: string; recordIds: string[]; days: number },
) {
  const expires = new Date();
  expires.setDate(expires.getDate() + input.days);
  const permission: Permission = {
    id: id("perm"),
    patientId: input.patientId,
    granteeId: input.granteeId,
    purpose: input.purpose,
    scope: input.scope,
    recordIds: input.recordIds,
    expiresAt: expires.toISOString(),
    revokedAt: null,
    createdAt: now(),
  };
  db.prepare(
    `INSERT INTO permissions (id,patient_id,grantee_id,purpose,scope,record_ids,expires_at,revoked_at,created_at)
     VALUES (?,?,?,?,?,?,?,?,?)`,
  ).run(
    permission.id,
    permission.patientId,
    permission.granteeId,
    permission.purpose,
    permission.scope,
    JSON.stringify(permission.recordIds),
    permission.expiresAt,
    null,
    permission.createdAt,
  );
  return permission;
}

function authenticateLogin(db: Database, email: string, suppliedPassword: string, ip: string) {
  const attemptKeys = [ip, "*"];
  const attempts = attemptKeys.map((key) =>
    db.prepare("SELECT * FROM login_attempts WHERE email = ? AND ip = ?").get(email, key) as Record<string, unknown> | undefined,
  );

  if (attempts.some((attempt) => attempt && Number(attempt.locked_until) > Date.now())) {
    throw new HttpError(429, "Too many sign-in attempts. Try again later.");
  }

  const user = db.prepare("SELECT * FROM users WHERE email = ? LIMIT 1").get(email) as Record<string, unknown> | undefined;
  const valid =
    user !== undefined &&
    verifyPassword(suppliedPassword, String(user.password_salt), String(user.password_hash)) &&
    String(user.status) === "Active";

  if (!valid) {
    attemptKeys.forEach((key, index) => {
      const current = attempts[index];
      const failures = (current ? Number(current.failures) : 0) + 1;
      const lockedUntil = failures >= 5 ? Date.now() + 15 * 60 * 1000 : 0;
      db.prepare(
        `INSERT INTO login_attempts (email,ip,failures,locked_until,updated_at) VALUES (?,?,?,?,?)
         ON CONFLICT(email,ip) DO UPDATE SET failures=excluded.failures, locked_until=excluded.locked_until, updated_at=excluded.updated_at`,
      ).run(email, key, failures, lockedUntil, now());
    });
    throw new HttpError(401, "Invalid email or password.");
  }

  for (const key of attemptKeys) {
    db.prepare("DELETE FROM login_attempts WHERE email = ? AND ip = ?").run(email, key);
  }
  return user;
}

function registerAccount(
  db: Database,
  input: { name: string; email: string; role: Role; password: string },
) {
  const { salt, hash } = hashPassword(input.password);
  const user: UserAccount = {
    id: id("user"),
    name: input.name,
    email: input.email,
    role: input.role,
    status: "Active",
    createdAt: now(),
  };
  db.prepare(
    "INSERT INTO users (id,name,email,role,status,password_salt,password_hash,can_switch_roles,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
  ).run(user.id, user.name, user.email, user.role, "Active", salt, hash, 0, user.createdAt);

  if (input.role === "patient") {
    db.prepare(
      `INSERT INTO profiles (id,user_id,full_name,role,health_id,phone,location,blood_group,allergies,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
    ).run(
      id("prof"),
      user.id,
      user.name,
      "patient",
      `MT-NG-${String(Math.floor(100000 + Math.random() * 900000))}`,
      "",
      "",
      "",
      "",
      now(),
    );
  }

  addAudit(db, user.id, null, "account_registered", { email: user.email, role: user.role, demo: true });
  addActivity(db, `New demo account created for ${user.name}`, `${user.role} · secure local backend`, "auth", user.id);
  return user;
}

export async function dispatchAction(
  session: Session | null,
  action: string,
  payload: Record<string, unknown> = {},
  options: DispatchOptions = {},
): Promise<ActionResult> {
  return transaction((db) => {
    switch (action) {
      case "loginUser": {
        const email = emailAddress(payload.email);
        const suppliedPassword = validPassword(payload.password);
        const user = authenticateLogin(db, email, suppliedPassword, options.ip ?? "local");
        const role = String(user.role) as Role;
        const token = createSession(db, String(user.id), role);
        addAudit(db, String(user.id), null, "login", { email, demo: true });
        addActivity(db, `${user.name} signed in`, `${role} · secure session`, "auth", String(user.id));
        return {
          user: publicUser(user),
          message: `Signed in as ${user.name}`,
          cookie: sessionCookie(token),
          _session: sessionForUser(db, user, role, token),
        };
      }

      case "registerUser": {
        const role = oneOf(payload.role, ["patient", "provider", "institution"] as const, "Account type");
        const name = text(payload.name, "Full name", 2, 80);
        const email = emailAddress(payload.email);
        const suppliedPassword = validPassword(payload.password);
        const exists = db.prepare("SELECT 1 FROM users WHERE email = ?").get(email);
        if (exists) throw new HttpError(409, "An account with this email already exists.");

        const user = registerAccount(db, { name, email, role, password: suppliedPassword });
        const token = createSession(db, user.id, role);
        return {
          user,
          message: `Welcome to MediTrail, ${user.name}`,
          cookie: sessionCookie(token),
          _session: sessionForUser(db, { ...user, can_switch_roles: 0 }, role, token),
        };
      }

      case "logoutUser": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(active.tokenHash);
        addAudit(db, active.userId, null, "logout", { demo: true });
        addActivity(db, `${active.user.name} signed out`, "Session ended", "auth", active.userId);
        return { message: "Signed out of the demo", clearCookie: true };
      }

      case "switchRole": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        if (!active.user.canSwitchRoles) {
          throw new HttpError(403, "Role switching is limited to seeded demo accounts.");
        }
        const role = oneOf(payload.role, ROLES as unknown as readonly Role[], "Workspace");
        db.prepare("UPDATE sessions SET role = ? WHERE token_hash = ?").run(role, active.tokenHash);
        addAudit(db, active.userId, null, "role_switched", { from: active.role, to: role, demo: true });
        addActivity(db, `Switched to ${role} workspace`, "Demo role preview", "auth", active.userId);
        return { message: `Switched to ${role} workspace`, _session: { ...active, role } };
      }

      case "updateProfile": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        requireRole(active, ["patient"]);
        const existing = db.prepare("SELECT * FROM profiles WHERE user_id = ? LIMIT 1").get(active.userId);
        if (!existing) throw new HttpError(404, "Profile not found.");
        const fullName = optionalText(payload.fullName, "Full name", 80) || String(existing.full_name);
        const phone = optionalText(payload.phone, "Phone", 60) || String(existing.phone);
        const location = optionalText(payload.location, "Location", 120) || String(existing.location);
        const bloodGroup = optionalText(payload.bloodGroup, "Blood group", 10) || String(existing.blood_group);
        const allergies = optionalText(payload.allergies, "Allergies", 300) || String(existing.allergies);
        db.prepare(
          `UPDATE profiles SET full_name=?, phone=?, location=?, blood_group=?, allergies=? WHERE user_id=?`,
        ).run(fullName, phone, location, bloodGroup, allergies, active.userId);
        db.prepare("UPDATE users SET name = ? WHERE id = ?").run(fullName, active.userId);
        addAudit(db, active.userId, null, "profile_updated", { demo: true });
        addActivity(db, "Health profile updated", `${fullName} · patient-controlled`, "profile", active.userId);
        return { message: "Demo profile updated" };
      }

      case "createRecord": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        const title = text(payload.title, "Record title", 2, 160);
        const category = oneOf(payload.category ?? "Other", RECORD_CATEGORIES, "Category");
        const recordDate = isoDate(payload.recordDate);
        const sourceLabel = text(payload.sourceLabel ?? "Patient upload", "Source", 2, 160);
        const storagePath = safeStoragePath(payload.storagePath ?? `demo/private/${id("file")}.pdf`);
        const contentHash = sha256Hash(payload.contentHash);
        const origin = oneOf(payload.origin ?? "patient", ["patient", "provider", "institution"] as const, "Origin");

        let patientId = active.userId;
        let status: RecordStatus = "uploaded";
        if (origin === "patient") {
          requireRole(active, ["patient"]);
          patientId = active.userId;
        } else {
          patientId = text(payload.patientId, "Patient", 2, 120);
          assertCanWritePatient(db, active, patientId, category);
          status = "pending";
        }

        const effectiveSource = origin === "patient" ? active.user.name : sourceLabel;
        const record = insertRecord(db, {
          patientId,
          title,
          category,
          recordDate,
          sourceLabel: effectiveSource,
          storagePath,
          contentHash,
          status,
        });
        addAudit(db, active.userId, record.id, "record_created", {
          category,
          source_label: effectiveSource,
          origin,
          demo: true,
        });
        addActivity(
          db,
          origin === "patient" ? `You uploaded ${record.title}` : `${effectiveSource} submitted ${record.title}`,
          `${category} · ${status === "pending" ? "pending verification" : "demo vault"}`,
          origin === "patient" ? "upload" : origin === "provider" ? "provider" : "institution",
          active.userId,
        );
        return { record, message: "Record added to the demo vault" };
      }

      case "createPermission": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        requireRole(active, ["patient"]);
        const granteeId = text(payload.granteeId, "Recipient", 2, 160);
        requireShareableGrantee(db, granteeId);
        const purpose = text(payload.purpose, "Purpose", 2, 200);
        const scope = oneOf(payload.scope ?? "Selected records", PERMISSION_SCOPES, "Scope");
        const days = integer(payload.days ?? 7, "Duration", 1, 365);
        const requestedRecordIds = stringArray(payload.recordIds ?? [], "Records", 100);
        const ownRecordIds = new Set(
          db.prepare("SELECT id FROM records WHERE patient_id = ?").all(active.userId).map((row) => String(row.id)),
        );
        const recordIds = requestedRecordIds.filter((recordId) => ownRecordIds.has(recordId));
        if (scope === "Selected records" && recordIds.length === 0) {
          throw new HttpError(400, "Select at least one of your records.");
        }
        if (requestedRecordIds.length !== recordIds.length) {
          throw new HttpError(403, "Permissions may only include your own records.");
        }

        const permission = insertPermission(db, {
          patientId: active.userId,
          granteeId,
          purpose,
          scope,
          recordIds,
          days,
        });
        addAudit(db, active.userId, null, "consent_granted", {
          grantee: granteeId,
          purpose,
          scope,
          demo: true,
        });
        addActivity(db, `You granted access to ${granteeId}`, `${scope} · ${days} day demo permission`, "share", active.userId);
        return { permission, message: "Demo permission created" };
      }

      case "revokePermission": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        requireRole(active, ["patient"]);
        const permissionId = text(payload.permissionId, "Permission", 2, 120);
        const permission = db.prepare("SELECT * FROM permissions WHERE id = ? LIMIT 1").get(permissionId);
        if (!permission) throw new HttpError(404, "Permission not found.");
        if (String(permission.patient_id) !== active.userId) {
          throw new HttpError(403, "You can only revoke your own permissions.");
        }
        if (permission.revoked_at) throw new HttpError(400, "Permission is already revoked.");
        db.prepare("UPDATE permissions SET revoked_at = ? WHERE id = ?").run(now(), permissionId);
        addAudit(db, active.userId, null, "consent_revoked", {
          permission_id: permissionId,
          grantee: permission.grantee_id,
          demo: true,
        });
        addActivity(db, `You revoked access for ${permission.grantee_id}`, "Permission is no longer active", "share", active.userId);
        return { permission: { ...permission, revoked_at: now() }, message: "Demo permission revoked" };
      }

      case "verifyRecord": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        const recordId = text(payload.recordId, "Record", 2, 120);
        const computedHash = sha256Hash(payload.computedHash, "Computed hash");
        const record = assertCanViewRecord(db, active, recordId);

        let result: VerifyResult;
        if (record.status === "pending" || !record.content_hash) {
          result = { status: "pending", message: "This record has no completed integrity reference yet." };
        } else {
          const matched = String(record.content_hash).toLowerCase() === computedHash.toLowerCase();
          result = {
            status: matched ? "verified" : "failed",
            message: matched
              ? "The document matches the recorded fingerprint. This does not prove clinical accuracy."
              : "The document does not match the recorded fingerprint.",
            proofReference: record.proof_reference ? String(record.proof_reference) : null,
          };
        }
        addAudit(
          db,
          active.userId,
          recordId,
          "integrity_check",
          { result: result.status, demo: true },
          record.proof_reference ? String(record.proof_reference) : null,
        );
        addActivity(
          db,
          `Integrity check ${result.status} for ${record.title}`,
          result.status === "verified" ? "Hash matched the stored fingerprint" : "Hash check did not match",
          "verification",
          active.userId,
        );
        return { result, message: result.message };
      }

      case "createProof": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        const recordId = optionalText(payload.recordId, "Record", 120);
        if (recordId) assertCanViewRecord(db, active, recordId);
        const reference = `DEMO-${randomBytes(5).toString("hex").toUpperCase()}-DEVNET`;
        if (recordId) db.prepare("UPDATE records SET proof_reference = ? WHERE id = ?").run(reference, recordId);
        addAudit(db, active.userId, recordId || null, "solana_proof_simulated", {
          reference,
          cluster: "devnet",
          simulated: true,
          demo: true,
        }, reference);
        addActivity(db, `Simulated Solana proof ${reference}`, "No transaction submitted — demo only", "proof", active.userId);
        return { reference, message: "No transaction submitted — demo only" };
      }

      case "createRequest": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        requireRole(active, ["patient"]);
        const providerId = text(payload.providerId, "Provider", 2, 120);
        const provider = db.prepare("SELECT name,status FROM providers WHERE id = ? LIMIT 1").get(providerId);
        if (!provider || String(provider.status) !== "Verified") {
          throw new HttpError(400, "Only verified demo providers can receive access requests.");
        }
        const providerName = String(provider.name);
        const request: AccessRequest = {
          id: id("req"),
          providerId,
          providerName,
          patientId: active.userId,
          patientName: active.user.name,
          purpose: text(payload.purpose ?? "Consultation", "Purpose", 2, 200),
          scope: oneOf(payload.scope ?? "Selected records", PERMISSION_SCOPES, "Scope"),
          status: "Pending",
          createdAt: now(),
        };
        db.prepare(
          `INSERT INTO requests (id,provider_id,provider_name,patient_id,patient_name,purpose,scope,status,created_at)
           VALUES (?,?,?,?,?,?,?,?,?)`,
        ).run(
          request.id,
          request.providerId,
          request.providerName,
          request.patientId,
          request.patientName,
          request.purpose,
          request.scope,
          request.status,
          request.createdAt,
        );
        addAudit(db, active.userId, null, "access_requested", {
          provider_id: providerId,
          purpose: request.purpose,
          demo: true,
        });
        addActivity(
          db,
          `${providerName} requested access to ${request.patientName}`,
          `${request.purpose} · ${request.scope}`,
          "request",
          active.userId,
        );
        return { request, message: "Demo access request submitted" };
      }

      case "respondRequest": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        requireRole(active, ["provider"]);
        const provider = requireVerifiedProvider(db, active);
        const requestId = text(payload.requestId, "Request", 2, 120);
        const request = db.prepare("SELECT * FROM requests WHERE id = ? LIMIT 1").get(requestId);
        if (!request) throw new HttpError(404, "Request not found.");
        if (String(request.provider_id) !== String(provider.id)) {
          throw new HttpError(403, "You can only respond to requests sent to your provider profile.");
        }
        if (String(request.status) !== "Pending") throw new HttpError(400, "Request has already been reviewed.");
        const status = payload.status === "Approved" ? "Approved" : "Declined";
        db.prepare("UPDATE requests SET status = ? WHERE id = ?").run(status, requestId);

        if (status === "Approved") {
          const grantee = providerUser(db, String(provider.id));
          if (!grantee) throw new HttpError(400, "No user account is linked to this provider profile.");
          insertPermission(db, {
            patientId: String(request.patient_id),
            granteeId: String(grantee.id),
            purpose: String(request.purpose),
            scope: String(request.scope),
            recordIds: [],
            days: 7,
          });
        }
        addAudit(db, active.userId, null, "access_request_reviewed", {
          request_id: requestId,
          status,
          demo: true,
        });
        addActivity(
          db,
          `You ${status.toLowerCase()} access for ${request.provider_name}`,
          `${request.purpose} · ${request.patient_name}`,
          "request",
          active.userId,
        );
        return { request: { ...request, status }, message: `Request ${status.toLowerCase()}` };
      }

      case "createSubmission": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        requireRole(active, ["institution"]);
        const provider = requireVerifiedProvider(db, active);
        const patientId = text(payload.patientId, "Patient", 2, 120);
        const patient = findPatient(db, patientId);
        if (!patient) throw new HttpError(400, "Select a valid patient account.");
        const category = oneOf(payload.category ?? "Laboratory", RECORD_CATEGORIES, "Category");
        const consent = activeConsent(db, active, String(patient.id));
        if (!consent || !consentAllowsRecord(consent, "new-record", category)) {
          throw new HttpError(403, "No active consent allows this submission type for this patient.");
        }

        const submission: Submission = {
          id: id("sub"),
          institutionId: String(provider.id),
          institutionName: String(provider.name),
          patientId: String(patient.id),
          patientName: String(patient.name),
          title: text(payload.title, "Title", 2, 160),
          category,
          recordDate: isoDate(payload.recordDate),
          sourceLabel: text(payload.sourceLabel ?? String(provider.name), "Source", 2, 160),
          contentHash: sha256Hash(payload.contentHash),
          status: "Pending verification",
          createdAt: now(),
        };
        db.prepare(
          `INSERT INTO submissions (id,institution_id,institution_name,patient_id,patient_name,title,category,record_date,source_label,content_hash,status,created_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        ).run(
          submission.id,
          submission.institutionId,
          submission.institutionName,
          submission.patientId,
          submission.patientName,
          submission.title,
          submission.category,
          submission.recordDate,
          submission.sourceLabel,
          submission.contentHash,
          submission.status,
          submission.createdAt,
        );
        addAudit(db, active.userId, null, "submission_created", { patient_id: submission.patientId, demo: true });
        addActivity(
          db,
          `${submission.institutionName} submitted ${submission.title}`,
          `For ${submission.patientName} · pending verification`,
          "institution",
          active.userId,
        );
        return { submission, message: "Demo submission created" };
      }

      case "reviewSubmission": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        requireRole(active, ["institution"]);
        const provider = requireVerifiedProvider(db, active);
        const submissionId = text(payload.submissionId, "Submission", 2, 120);
        const submission = db.prepare("SELECT * FROM submissions WHERE id = ? LIMIT 1").get(submissionId);
        if (!submission) throw new HttpError(404, "Submission not found.");
        if (String(submission.institution_id) !== String(provider.id)) {
          throw new HttpError(403, "You can only review your institution's submissions.");
        }
        if (String(submission.status) !== "Pending verification") {
          throw new HttpError(400, "Submission has already been reviewed.");
        }
        const status = payload.status === "Verified" ? "Verified" : "Rejected";
        if (status === "Verified") {
          const consent = activeConsent(db, active, String(submission.patient_id));
          if (!consent || !consentAllowsRecord(consent, String(submission.id), String(submission.category))) {
            throw new HttpError(403, "Consent for this submission is no longer active.");
          }
        }
        db.prepare("UPDATE submissions SET status = ? WHERE id = ?").run(status, submissionId);

        if (status === "Verified") {
          insertRecord(db, {
            patientId: String(submission.patient_id),
            title: String(submission.title),
            category: String(submission.category),
            recordDate: String(submission.record_date),
            sourceLabel: String(submission.source_label),
            storagePath: `demo/private/${submission.id}.pdf`,
            contentHash: String(submission.content_hash),
            status: "verified",
          });
        }
        addAudit(db, active.userId, null, "submission_reviewed", {
          submission_id: submissionId,
          status,
          demo: true,
        });
        addActivity(
          db,
          `Submission ${submission.title} ${status.toLowerCase()}`,
          `${submission.institution_name} · ${submission.patient_name}`,
          "institution",
          active.userId,
        );
        return { submission: { ...submission, status }, message: `Submission ${status.toLowerCase()}` };
      }

      case "createProviderApplication": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        requireRole(active, ["provider", "institution"]);
        const provider: Provider = {
          id: id("prov"),
          name: text(payload.name, "Name", 2, 160),
          type: oneOf(payload.type ?? "Clinic", ["Clinic", "Doctor", "Hospital", "Laboratory"] as const, "Type"),
          registrationReference: text(payload.registrationReference, "Registration", 2, 120),
          location: text(payload.location ?? "Nigeria", "Location", 2, 160),
          status: "Pending",
          createdAt: now(),
        };
        db.prepare(
          `INSERT INTO providers (id,name,type,registration_reference,location,status,applicant_user_id,created_at) VALUES (?,?,?,?,?,?,?,?)`,
        ).run(
          provider.id,
          provider.name,
          provider.type,
          provider.registrationReference,
          provider.location,
          provider.status,
          active.userId,
          provider.createdAt,
        );
        addAudit(db, active.userId, null, "provider_application_created", { provider_id: provider.id, demo: true });
        addActivity(
          db,
          `${provider.name} applied as a provider`,
          `${provider.type} · pending admin review`,
          "provider",
          active.userId,
        );
        return { provider, message: "Provider application submitted for review" };
      }

      case "reviewProvider": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        requireRole(active, ["admin"]);
        const providerId = text(payload.providerId, "Provider", 2, 120);
        const provider = db.prepare("SELECT * FROM providers WHERE id = ? LIMIT 1").get(providerId);
        if (!provider) throw new HttpError(404, "Provider not found.");
        const applicantRow = provider.applicant_user_id
          ? db.prepare("SELECT id FROM users WHERE id = ? LIMIT 1").get(String(provider.applicant_user_id))
          : null;
        const status = payload.status === "Suspended" ? "Suspended" : "Verified";
        db.prepare("UPDATE providers SET status = ? WHERE id = ?").run(status, providerId);
        const linkedUsers = db
          .prepare("SELECT id FROM users WHERE provider_id = ?")
          .all(providerId) as Array<{ id: string }>;
        if (applicantRow) linkedUsers.push({ id: String(applicantRow.id) });
        for (const linked of linkedUsers) {
          if (status === "Suspended") {
            db.prepare("DELETE FROM sessions WHERE user_id = ?").run(linked.id);
          } else if (String(applicantRow?.id ?? "") === linked.id) {
            db.prepare("UPDATE users SET provider_id = ? WHERE id = ?").run(providerId, linked.id);
          }
        }
        addAudit(db, active.userId, null, "provider_reviewed", { provider_id: providerId, status, demo: true });
        addActivity(
          db,
          `Admin ${status.toLowerCase()} ${provider.name}`,
          `${provider.type} · ${provider.registration_reference}`,
          "admin",
          active.userId,
        );
        return { provider: { ...provider, status }, message: `Provider ${status.toLowerCase()}` };
      }

      case "inviteStaff": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        requireRole(active, ["institution"]);
        const provider = requireVerifiedProvider(db, active);
        const staff: StaffMember = {
          id: id("staff"),
          name: text(payload.name, "Name", 2, 120),
          email: emailAddress(payload.email),
          role: text(payload.role ?? "Verifier", "Staff role", 2, 120),
          status: "Invited",
          createdAt: now(),
        };
        db.prepare("INSERT INTO staff (id,institution_id,name,email,role,status,created_at) VALUES (?,?,?,?,?,?,?)").run(
          staff.id,
          String(provider.id),
          staff.name,
          staff.email,
          staff.role,
          staff.status,
          staff.createdAt,
        );
        addAudit(db, active.userId, null, "staff_invited", { staff_id: staff.id, demo: true });
        addActivity(
          db,
          `Invited ${staff.name} to the institution portal`,
          `${staff.role} · demo invitation`,
          "institution",
          active.userId,
        );
        return { staff, message: "Demo staff invitation created" };
      }

      case "updateUser": {
        const active = session ?? (() => {
          throw new HttpError(401, "Sign in to continue.");
        })();
        requireRole(active, ["admin"]);
        const userId = text(payload.userId, "User", 2, 120);
        if (userId === active.userId) throw new HttpError(400, "You cannot change your own admin status.");
        const user = db.prepare("SELECT * FROM users WHERE id = ? LIMIT 1").get(userId);
        if (!user) throw new HttpError(404, "User not found.");
        const status = payload.status === "Suspended" ? "Suspended" : "Active";
        db.prepare("UPDATE users SET status = ? WHERE id = ?").run(status, userId);
        if (status === "Suspended") db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
        addAudit(db, active.userId, null, "user_status_changed", { user_id: userId, status, demo: true });
        addActivity(
          db,
          `Admin set ${user.name} to ${status.toLowerCase()}`,
          `${user.role} · demo account`,
          "admin",
          active.userId,
        );
        return { user: { ...publicUser(user), status }, message: `User ${status.toLowerCase()}` };
      }

      default:
        throw new HttpError(400, `Unknown action: ${action}`);
    }
  });
}

function mapRecord(row: Record<string, unknown>): RecordItem {
  return {
    id: String(row.id),
    patientId: String(row.patient_id),
    title: String(row.title),
    category: String(row.category),
    recordDate: String(row.record_date),
    sourceLabel: String(row.source_label),
    storagePath: String(row.storage_path),
    contentHash: String(row.content_hash),
    proofReference: row.proof_reference ? String(row.proof_reference) : null,
    status: String(row.status) as RecordStatus,
    createdAt: String(row.created_at),
  };
}

function mapPermission(row: Record<string, unknown>): Permission {
  return {
    id: String(row.id),
    patientId: String(row.patient_id),
    granteeId: String(row.grantee_id),
    purpose: String(row.purpose),
    scope: String(row.scope),
    recordIds: parseJson<string[]>(row.record_ids, []),
    expiresAt: String(row.expires_at),
    revokedAt: row.revoked_at ? String(row.revoked_at) : null,
    createdAt: String(row.created_at),
  };
}

function mapAudit(row: Record<string, unknown>): AuditEvent {
  return {
    id: String(row.id),
    actorId: String(row.actor_id),
    recordId: row.record_id ? String(row.record_id) : null,
    action: String(row.action),
    metadata: parseJson<Record<string, unknown>>(row.metadata, {}),
    proofReference: row.proof_reference ? String(row.proof_reference) : null,
    createdAt: String(row.created_at),
  };
}

function mapActivity(row: Record<string, unknown>): Activity {
  return {
    id: String(row.id),
    title: String(row.title),
    detail: String(row.detail),
    kind: String(row.kind) as Activity["kind"],
    createdAt: String(row.created_at),
  };
}

function mapProvider(row: Record<string, unknown>): Provider {
  return {
    id: String(row.id),
    name: String(row.name),
    type: String(row.type),
    registrationReference: String(row.registration_reference),
    location: String(row.location),
    status: String(row.status) as Provider["status"],
    createdAt: String(row.created_at),
  };
}

function mapRequest(row: Record<string, unknown>): AccessRequest {
  return {
    id: String(row.id),
    providerId: String(row.provider_id),
    providerName: String(row.provider_name),
    patientId: String(row.patient_id),
    patientName: String(row.patient_name),
    purpose: String(row.purpose),
    scope: String(row.scope),
    status: String(row.status) as AccessRequest["status"],
    createdAt: String(row.created_at),
  };
}

function mapSubmission(row: Record<string, unknown>): Submission {
  return {
    id: String(row.id),
    institutionId: String(row.institution_id),
    institutionName: String(row.institution_name),
    patientId: String(row.patient_id),
    patientName: String(row.patient_name),
    title: String(row.title),
    category: String(row.category),
    recordDate: String(row.record_date),
    sourceLabel: String(row.source_label),
    contentHash: String(row.content_hash),
    status: String(row.status) as Submission["status"],
    createdAt: String(row.created_at),
  };
}

function mapStaff(row: Record<string, unknown>): StaffMember {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role),
    status: String(row.status) as StaffMember["status"],
    createdAt: String(row.created_at),
  };
}

function publicUser(row: Record<string, unknown>): UserAccount {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role) as Role,
    status: String(row.status) as UserAccount["status"],
    createdAt: String(row.created_at),
  };
}

function mapUser(row: Record<string, unknown>, redact: boolean): UserAccount {
  return {
    id: String(row.id),
    name: String(row.name),
    email: redact ? "[redacted]" : String(row.email),
    role: String(row.role) as Role,
    status: String(row.status) as UserAccount["status"],
    createdAt: String(row.created_at),
  };
}

export async function loadState(session: Session): Promise<AppState> {
  const db = await getDb();
  const user = db.prepare("SELECT * FROM users WHERE id = ? LIMIT 1").get(session.userId);
  if (!user || String(user.status) !== "Active") throw new HttpError(401, "This account is no longer active.");

  const allRecords = db.prepare("SELECT * FROM records ORDER BY created_at DESC").all().map(mapRecord);
  const allPermissions = db.prepare("SELECT * FROM permissions ORDER BY created_at DESC").all().map(mapPermission);
  const allAudit = db.prepare("SELECT * FROM audit ORDER BY created_at DESC LIMIT 200").all().map(mapAudit);
  const allActivities = db.prepare("SELECT * FROM activities ORDER BY created_at DESC").all();
  const allProviders = db.prepare("SELECT * FROM providers ORDER BY created_at DESC").all();
  const allRequests = db.prepare("SELECT * FROM requests ORDER BY created_at DESC").all();
  const allSubmissions = db.prepare("SELECT * FROM submissions ORDER BY created_at DESC").all();
  const allStaff = db.prepare("SELECT * FROM staff ORDER BY created_at DESC").all();
  const allUsers = db.prepare("SELECT * FROM users ORDER BY created_at DESC").all();
  const actor = actorName(session);
  const provider = findProviderForActor(db, session);
  const providerId = provider && String(provider.status) === "Verified" ? String(provider.id) : "";
  const providerVerified = providerId !== "";
  const accountRole = session.user.role;
  const isAdmin = accountRole === "admin";
  const activePermissions = allPermissions.filter(
    (permission) => !permission.revokedAt && new Date(permission.expiresAt).getTime() > Date.now(),
  );

  let records: RecordItem[];
  if (isAdmin) records = allRecords;
  else if (accountRole === "patient") records = allRecords.filter((record) => record.patientId === session.userId);
  else if ((accountRole === "provider" || accountRole === "institution") && providerVerified) {
    records = allRecords.filter(
      (record) =>
        record.patientId === session.userId ||
        activePermissions.some(
          (permission) =>
            permission.patientId === record.patientId &&
            (permission.granteeId === session.userId || permission.granteeId === providerId) &&
            consentAllowsRecord(permission, record.id, record.category),
        ),
    );
  } else records = [];

  let permissions: Permission[];
  if (isAdmin) permissions = allPermissions;
  else if (accountRole === "patient") permissions = allPermissions.filter((permission) => permission.patientId === session.userId);
  else if ((accountRole === "provider" || accountRole === "institution") && providerVerified) {
    permissions = allPermissions.filter(
      (permission) => permission.granteeId === session.userId || permission.granteeId === providerId,
    );
  } else permissions = [];

  const visibleRecordIds = new Set(records.map((record) => record.id));
  let audit: AuditEvent[];
  if (isAdmin) audit = allAudit;
  else {
    audit = allAudit.filter((event) => {
      if (event.actorId === session.userId) return true;
      if (event.recordId && visibleRecordIds.has(event.recordId)) return true;
      const metadata = event.metadata ?? {};
      return (
        metadata.grantee === actor ||
        metadata.patient_id === session.userId ||
        metadata.grantee_id === session.userId
      );
    });
  }

  const activities = allActivities
    .filter((row) => isAdmin || row.owner_id === null || row.owner_id === session.userId)
    .map(mapActivity);

  const providers = allProviders
    .filter((row) => isAdmin || String(row.status) === "Verified")
    .map(mapProvider);

  let requests: AccessRequest[];
  if (isAdmin) requests = allRequests.map(mapRequest);
  else if (accountRole === "patient") {
    requests = allRequests.filter((row) => String(row.patient_id) === session.userId).map(mapRequest);
  } else if (accountRole === "provider" && providerVerified) {
    requests = allRequests.filter((row) => String(row.provider_id) === providerId).map(mapRequest);
  } else requests = [];

  let submissions: Submission[];
  if (isAdmin) submissions = allSubmissions.map(mapSubmission);
  else if (accountRole === "patient") {
    submissions = allSubmissions.filter((row) => String(row.patient_id) === session.userId).map(mapSubmission);
  } else if (accountRole === "institution" && providerVerified) {
    submissions = allSubmissions.filter((row) => String(row.institution_id) === providerId).map(mapSubmission);
  } else submissions = [];

  const staff =
    isAdmin || (accountRole === "institution" && providerVerified)
      ? allStaff
          .filter((row) => isAdmin || String(row.institution_id) === providerId)
          .map(mapStaff)
      : [];

  const visibleUserIds = new Set<string>([session.userId]);
  if (!isAdmin) {
    for (const record of records) visibleUserIds.add(record.patientId);
    for (const permission of permissions) {
      visibleUserIds.add(permission.patientId);
      visibleUserIds.add(permission.granteeId);
    }
    for (const request of requests) visibleUserIds.add(request.patientId);
    for (const submission of submissions) visibleUserIds.add(submission.patientId);
    for (const candidate of allUsers) {
      if (String(candidate.status) !== "Active" || !candidate.provider_id) continue;
      const linked = db.prepare("SELECT status FROM providers WHERE id = ? LIMIT 1").get(String(candidate.provider_id));
      if (linked && String(linked.status) === "Verified") visibleUserIds.add(String(candidate.id));
    }
  }

  const users = allUsers
    .filter((row) => isAdmin || visibleUserIds.has(String(row.id)))
    .map((row) => mapUser(row, !isAdmin && String(row.id) !== session.userId));

  const profileRow = db.prepare("SELECT * FROM profiles WHERE user_id = ? LIMIT 1").get(session.userId);
  const profile: Profile = profileRow
    ? {
        id: String(profileRow.id),
        fullName: String(profileRow.full_name),
        role: String(profileRow.role) as Role,
        healthId: String(profileRow.health_id),
        phone: String(profileRow.phone),
        location: String(profileRow.location),
        bloodGroup: String(profileRow.blood_group),
        allergies: String(profileRow.allergies),
        createdAt: String(profileRow.created_at),
      }
    : {
        id: "profile-demo",
        fullName: String(user.name),
        role: session.role,
        healthId: "—",
        phone: "",
        location: "",
        bloodGroup: "",
        allergies: "",
        createdAt: now(),
      };

  return {
    role: session.role,
    currentUserId: session.userId,
    canSwitchRoles: session.user.canSwitchRoles,
    profile,
    records,
    permissions,
    audit,
    activities,
    providers,
    requests,
    submissions,
    staff,
    users,
  };
}

export async function listDemoAccounts() {
  const db = await getDb();
  const rows = db
    .prepare(
      `SELECT id,name,email,role FROM users
       WHERE status = 'Active' AND can_switch_roles = 1
       ORDER BY CASE WHEN email = 'joelmiracle96@gmail.com' THEN -1 ELSE 0 END,
                CASE role WHEN 'patient' THEN 0 WHEN 'provider' THEN 1 WHEN 'institution' THEN 2 ELSE 3 END,
                created_at ASC
       LIMIT 8`,
    )
    .all();
  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role) as Role,
  }));
}
