import { demoAdminId, demoInstitutionId, demoPatientId, demoProviderId } from "./runtime";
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
} from "./types";

type DemoStore = AppState;

function now() {
  return new Date().toISOString();
}

function id(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function initialStore(): DemoStore {
  const createdAt = now();
  const profile: Profile = {
    id: demoPatientId,
    fullName: "David Johnson",
    role: "patient",
    healthId: "MT-NG-000184",
    phone: "+234 803 000 1842",
    location: "Lagos, Nigeria",
    bloodGroup: "O+",
    allergies: "Penicillin",
    createdAt,
  };

  const records: RecordItem[] = [
    {
      id: "rec-1",
      patientId: demoPatientId,
      title: "Complete Blood Count",
      category: "Laboratory",
      recordDate: "2026-10-12",
      sourceLabel: "HealthFirst Diagnostics",
      storagePath: "demo/private/rec-1.pdf",
      contentHash: "cb64575104666c0990452d073f91baa6cb4a40c532a94cdaa3169891a1c12af5",
      proofReference: "DEMO-CBC-DEVNET",
      status: "verified",
      createdAt,
    },
    {
      id: "rec-2",
      patientId: demoPatientId,
      title: "General Consultation",
      category: "Consultation",
      recordDate: "2026-10-03",
      sourceLabel: "Greenfield Medical Centre",
      storagePath: "demo/private/rec-2.pdf",
      contentHash: "c5564d8479fb03f5fea17db7c9246e2d42608930717cb850f9aef0d0fe956bf3",
      proofReference: "DEMO-CONSULT-DEVNET",
      status: "verified",
      createdAt,
    },
    {
      id: "rec-3",
      patientId: demoPatientId,
      title: "Vitamin D Test",
      category: "Laboratory",
      recordDate: "2026-09-22",
      sourceLabel: "Patient upload",
      storagePath: "demo/private/rec-3.pdf",
      contentHash: "8574b777d1bbeea8abb8776919be68bd8169d8cdd3e5573ac57bfdcc08f31bac",
      proofReference: null,
      status: "uploaded",
      createdAt,
    },
    {
      id: "rec-4",
      patientId: demoPatientId,
      title: "Prescription - Medication",
      category: "Prescription",
      recordDate: "2026-09-20",
      sourceLabel: "Dr. Amara Okafor",
      storagePath: "demo/private/rec-4.pdf",
      contentHash: "265a6a13c576f23c7eeea13a6df34d1c63c2a00ee8c7f730852dbab4bb2365b6",
      proofReference: null,
      status: "pending",
      createdAt,
    },
  ];

  const permissions: Permission[] = [
    {
      id: "perm-1",
      patientId: demoPatientId,
      granteeId: "Dr. Amara Okafor",
      purpose: "Specialist consultation",
      scope: "Selected records",
      recordIds: ["rec-1"],
      expiresAt: "2026-11-30T23:59:59.000Z",
      revokedAt: null,
      createdAt,
    },
    {
      id: "perm-2",
      patientId: demoPatientId,
      granteeId: "HealthFirst Diagnostics",
      purpose: "Follow-up laboratory review",
      scope: "Laboratory records",
      recordIds: ["rec-1", "rec-3"],
      expiresAt: "2026-12-10T23:59:59.000Z",
      revokedAt: null,
      createdAt,
    },
  ];

  const audit: AuditEvent[] = [
    {
      id: "audit-1",
      actorId: demoPatientId,
      recordId: "rec-1",
      action: "record_created",
      metadata: { source: "demo seed", source_label: "HealthFirst Diagnostics" },
      createdAt,
    },
    {
      id: "audit-2",
      actorId: demoPatientId,
      recordId: null,
      action: "consent_granted",
      metadata: { grantee: "Dr. Amara Okafor", purpose: "Specialist consultation" },
      createdAt,
    },
    {
      id: "audit-3",
      actorId: demoPatientId,
      recordId: "rec-2",
      action: "integrity_check",
      metadata: { result: "verified" },
      proofReference: "DEMO-CONSULT-DEVNET",
      createdAt,
    },
  ];

  const activities: Activity[] = [
    { id: "act-1", title: "HealthFirst Diagnostics added Complete Blood Count", detail: "Laboratory · 12 Oct 2026", kind: "provider", createdAt },
    { id: "act-2", title: "You granted access to Dr. Amara Okafor", detail: "Selected records · 7 day demo permission", kind: "share", createdAt },
    { id: "act-3", title: "Integrity check passed for General Consultation", detail: "Hash matched the stored fingerprint", kind: "verification", createdAt },
    { id: "act-4", title: "You uploaded Vitamin D Test", detail: "Patient-uploaded document · 22 Sep 2026", kind: "upload", createdAt },
    { id: "act-5", title: "Greenfield Medical Centre submitted a record", detail: "Pending verification · demo submission", kind: "institution", createdAt },
  ];

  const providers: Provider[] = [
    { id: "prov-1", name: "Dr. Amara Okafor", type: "Doctor", registrationReference: "MDCN/DEMO/10482", location: "Lagos, Nigeria", status: "Verified", createdAt },
    { id: "prov-2", name: "HealthFirst Diagnostics", type: "Laboratory", registrationReference: "LAB/DEMO/2210", location: "Abuja, Nigeria", status: "Verified", createdAt },
    { id: "prov-3", name: "Greenfield Medical Centre", type: "Hospital", registrationReference: "HOSP/DEMO/7741", location: "Port Harcourt, Nigeria", status: "Verified", createdAt },
    { id: "prov-4", name: "Lakeside Specialist Clinic", type: "Clinic", registrationReference: "CLINIC/DEMO/3390", location: "Ibadan, Nigeria", status: "Pending", createdAt },
  ];

  const requests: AccessRequest[] = [
    { id: "req-1", providerId: "prov-1", providerName: "Dr. Amara Okafor", patientId: demoPatientId, patientName: "David Johnson", purpose: "Specialist consultation", scope: "Selected records", status: "Approved", createdAt },
    { id: "req-2", providerId: "prov-2", providerName: "HealthFirst Diagnostics", patientId: demoPatientId, patientName: "David Johnson", purpose: "Follow-up laboratory review", scope: "Laboratory records", status: "Pending", createdAt },
    { id: "req-3", providerId: "prov-3", providerName: "Greenfield Medical Centre", patientId: demoPatientId, patientName: "David Johnson", purpose: "Care continuity review", scope: "Consultation records", status: "Pending", createdAt },
  ];

  const submissions: Submission[] = [
    { id: "sub-1", institutionId: "prov-3", institutionName: "Greenfield Medical Centre", patientId: demoPatientId, patientName: "David Johnson", title: "Care Summary", category: "Consultation", recordDate: "2026-10-03", sourceLabel: "Greenfield Medical Centre", contentHash: "c5564d8479fb03f5fea17db7c9246e2d42608930717cb850f9aef0d0fe956bf3", status: "Verified", createdAt },
    { id: "sub-2", institutionId: "prov-2", institutionName: "HealthFirst Diagnostics", patientId: demoPatientId, patientName: "David Johnson", title: "Lipid Panel", category: "Laboratory", recordDate: "2026-11-18", sourceLabel: "HealthFirst Diagnostics", contentHash: "8f6f3f0d0e5d2b1a9c4e7b6d5a3f2e1d0c9b8a7f6e5d4c3b2a1908f7e6d5c4", status: "Pending verification", createdAt },
  ];

  const staff: StaffMember[] = [
    { id: "staff-1", name: "Ngozi Eze", email: "ngozi.demo@healthfirst.ng", role: "Lab manager", status: "Active", createdAt },
    { id: "staff-2", name: "Tunde Bello", email: "tunde.demo@healthfirst.ng", role: "Records officer", status: "Active", createdAt },
    { id: "staff-3", name: "Ada Nwosu", email: "ada.demo@healthfirst.ng", role: "Verifier", status: "Invited", createdAt },
  ];

  const users: UserAccount[] = [
    { id: demoPatientId, name: "David Johnson", email: "david.demo@example.ng", role: "patient", status: "Active", createdAt },
    { id: demoProviderId, name: "Dr. Amara Okafor", email: "amara.demo@example.ng", role: "provider", status: "Active", createdAt },
    { id: demoInstitutionId, name: "HealthFirst Diagnostics", email: "ops.demo@healthfirst.ng", role: "institution", status: "Active", createdAt },
    { id: "user-4", name: "Lakeside Specialist Clinic", email: "admin.demo@lakeside.ng", role: "provider", status: "Active", createdAt },
    { id: demoAdminId, name: "MediTrail Admin", email: "admin.demo@meditrail.ng", role: "admin", status: "Active", createdAt },
  ];

  return {
    role: "patient",
    currentUserId: null,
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

const globalWithStore = globalThis as typeof globalThis & { __meditrailStore?: DemoStore };
const freshStore = initialStore();
const existingStore = globalWithStore.__meditrailStore as Partial<DemoStore> | undefined;
globalWithStore.__meditrailStore = existingStore
  ? {
      ...freshStore,
      ...existingStore,
      records: existingStore.records ?? freshStore.records,
      permissions: existingStore.permissions ?? freshStore.permissions,
      audit: existingStore.audit ?? freshStore.audit,
      activities: existingStore.activities ?? freshStore.activities,
      providers: existingStore.providers ?? freshStore.providers,
      requests: existingStore.requests ?? freshStore.requests,
      submissions: existingStore.submissions ?? freshStore.submissions,
      staff: existingStore.staff ?? freshStore.staff,
      users: existingStore.users ?? freshStore.users,
      currentUserId: existingStore.currentUserId ?? freshStore.currentUserId,
      profile: existingStore.profile ?? freshStore.profile,
    }
  : freshStore;
export const demoStore = globalWithStore.__meditrailStore;

function addAudit(action: string, actorId: string, recordId: string | null, metadata: Record<string, unknown>, proofReference?: string | null) {
  demoStore.audit.unshift({ id: id("audit"), actorId, recordId, action, metadata, proofReference: proofReference ?? null, createdAt: now() });
}

function addActivity(title: string, detail: string, kind: Activity["kind"]) {
  demoStore.activities.unshift({ id: id("act"), title, detail, kind, createdAt: now() });
}

function str(value: unknown, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}

function num(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function stringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function actorForRole(role: Role) {
  if (role === "provider") return demoProviderId;
  if (role === "institution") return demoInstitutionId;
  if (role === "admin") return demoAdminId;
  return demoPatientId;
}

export function getAppState(): AppState {
  return {
    ...demoStore,
    currentUserId: demoStore.currentUserId,
    records: demoStore.records.slice(),
    permissions: demoStore.permissions.slice(),
    audit: demoStore.audit.slice(),
    activities: demoStore.activities.slice(),
    providers: demoStore.providers.slice(),
    requests: demoStore.requests.slice(),
    submissions: demoStore.submissions.slice(),
    staff: demoStore.staff.slice(),
    users: demoStore.users.slice(),
    profile: { ...demoStore.profile },
  };
}

export function listDemoRecords() {
  return demoStore.records.slice().sort((a, b) => b.recordDate.localeCompare(a.recordDate));
}

export function createDemoRecord(input: {
  title: string;
  category: string;
  recordDate: string;
  sourceLabel: string;
  storagePath: string;
  contentHash: string;
  patientId?: string;
  status?: RecordStatus;
  origin?: "patient" | "provider" | "institution";
}) {
  const origin = input.origin ?? (input.patientId ? "provider" : "patient");
  const record: RecordItem = {
    id: id("rec"),
    patientId: input.patientId ?? demoPatientId,
    title: input.title,
    category: input.category,
    recordDate: input.recordDate,
    sourceLabel: input.sourceLabel,
    storagePath: input.storagePath,
    contentHash: input.contentHash,
    proofReference: null,
    status: input.status ?? (input.patientId ? "pending" : "uploaded"),
    createdAt: now(),
  };
  demoStore.records.unshift(record);
  addAudit("record_created", actorForRole(origin === "patient" ? "patient" : origin === "provider" ? "provider" : "institution"), record.id, {
    category: record.category,
    source_label: record.sourceLabel,
    origin,
  });
  addActivity(
    origin === "patient" ? `You uploaded ${record.title}` : `${record.sourceLabel} submitted ${record.title}`,
    `${record.category} · ${record.status === "pending" ? "pending verification" : "demo vault"}`,
    origin === "patient" ? "upload" : origin === "provider" ? "provider" : "institution",
  );
  return record;
}

export function listDemoPermissions() {
  return demoStore.permissions.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createDemoPermission(input: {
  granteeId: string;
  purpose: string;
  scope: string;
  recordIds: string[];
  days: number;
}) {
  const expires = new Date();
  expires.setDate(expires.getDate() + input.days);
  const permission: Permission = {
    id: id("perm"),
    patientId: demoPatientId,
    granteeId: input.granteeId,
    purpose: input.purpose,
    scope: input.scope,
    recordIds: input.recordIds,
    expiresAt: expires.toISOString(),
    revokedAt: null,
    createdAt: now(),
  };
  demoStore.permissions.unshift(permission);
  addAudit("consent_granted", demoPatientId, null, {
    grantee: permission.granteeId,
    purpose: permission.purpose,
    scope: permission.scope,
  });
  addActivity(`You granted access to ${permission.granteeId}`, `${permission.scope} · ${input.days} day demo permission`, "share");
  return permission;
}

export function revokeDemoPermission(permissionId: string) {
  const permission = demoStore.permissions.find((item) => item.id === permissionId);
  if (!permission) return null;
  permission.revokedAt = now();
  addAudit("consent_revoked", demoPatientId, null, { permission_id: permissionId, grantee: permission.granteeId });
  addActivity(`You revoked access for ${permission.granteeId}`, "Permission is no longer active", "share");
  return permission;
}

export function verifyDemoRecord(recordId: string, computedHash: string) {
  const record = demoStore.records.find((item) => item.id === recordId);
  if (!record) return { status: "error" as const, message: "Record not found." };

  if (record.status === "pending") {
    return { status: "pending" as const, message: "This record has no completed integrity reference yet." };
  }

  const normalized = computedHash.trim().toLowerCase();
  const status = normalized === record.contentHash.toLowerCase() ? ("verified" as const) : ("failed" as const);
  addAudit("integrity_check", demoPatientId, recordId, { result: status, proof_reference: record.proofReference }, record.proofReference);
  addActivity(`Integrity check ${status} for ${record.title}`, status === "verified" ? "Hash matched the stored fingerprint" : "Hash did not match the stored fingerprint", "verification");

  return {
    status,
    message:
      status === "verified"
        ? "The document matches the recorded fingerprint. This does not prove clinical accuracy."
        : "The document does not match the recorded fingerprint.",
    proofReference: record.proofReference,
  };
}

export function listDemoAudit() {
  return demoStore.audit.slice(0, 100);
}

export function createDemoProof(recordId: string | null) {
  const reference = `DEMO-${Math.random().toString(36).slice(2, 10).toUpperCase()}-DEVNET`;
  const record = demoStore.records.find((item) => item.id === recordId);
  if (record) record.proofReference = reference;
  addAudit("solana_proof_simulated", demoPatientId, recordId, { reference, cluster: "devnet", simulated: true }, reference);
  addActivity(`Simulated Solana proof ${reference}`, "No transaction submitted — demo only", "proof");
  return reference;
}

function createDemoRequest(input: { providerId: string; providerName: string; patientId: string; patientName: string; purpose: string; scope: string }) {
  const request: AccessRequest = {
    id: id("req"),
    ...input,
    status: "Pending",
    createdAt: now(),
  };
  demoStore.requests.unshift(request);
  addActivity(`${input.providerName} requested access to ${input.patientName}`, `${input.purpose} · ${input.scope}`, "request");
  return request;
}

function respondDemoRequest(requestId: string, status: "Approved" | "Declined") {
  const request = demoStore.requests.find((item) => item.id === requestId);
  if (!request) return null;
  request.status = status;
  addActivity(`You ${status.toLowerCase()} access for ${request.providerName}`, `${request.purpose} · ${request.patientName}`, "request");
  if (status === "Approved") {
    createDemoPermission({
      granteeId: request.providerName,
      purpose: request.purpose,
      scope: request.scope,
      recordIds: [],
      days: 7,
    });
  }
  return request;
}

function createDemoSubmission(input: {
  title: string;
  category: string;
  recordDate: string;
  patientName: string;
  sourceLabel: string;
  contentHash: string;
}) {
  const submission: Submission = {
    id: id("sub"),
    institutionId: "prov-2",
    institutionName: "HealthFirst Diagnostics",
    patientId: demoPatientId,
    patientName: input.patientName || "David Johnson",
    title: input.title,
    category: input.category,
    recordDate: input.recordDate,
    sourceLabel: input.sourceLabel,
    contentHash: input.contentHash,
    status: "Pending verification",
    createdAt: now(),
  };
  demoStore.submissions.unshift(submission);
  addActivity(`${submission.institutionName} submitted ${submission.title}`, `For ${submission.patientName} · pending verification`, "institution");
  return submission;
}

function reviewDemoSubmission(submissionId: string, status: "Verified" | "Rejected") {
  const submission = demoStore.submissions.find((item) => item.id === submissionId);
  if (!submission) return null;
  submission.status = status;
  if (status === "Verified") {
    createDemoRecord({
      title: submission.title,
      category: submission.category,
      recordDate: submission.recordDate,
      sourceLabel: submission.sourceLabel,
      storagePath: `demo/private/${submission.id}.pdf`,
      contentHash: submission.contentHash,
      patientId: submission.patientId,
      status: "verified",
      origin: "institution",
    });
  }
  addActivity(`Submission ${submission.title} ${status.toLowerCase()}`, `${submission.institutionName} · ${submission.patientName}`, "institution");
  return submission;
}

function createDemoProvider(input: { name: string; type: string; registrationReference: string; location: string }) {
  const provider: Provider = {
    id: id("prov"),
    name: input.name,
    type: input.type,
    registrationReference: input.registrationReference,
    location: input.location,
    status: "Pending",
    createdAt: now(),
  };
  demoStore.providers.unshift(provider);
  demoStore.users.unshift({
    id: provider.id,
    name: input.name,
    email: `review.demo@${input.type.toLowerCase()}.ng`,
    role: "provider",
    status: "Active",
    createdAt: now(),
  });
  addActivity(`${input.name} applied as a provider`, `${input.type} · pending admin review`, "provider");
  return provider;
}

function reviewDemoProvider(providerId: string, status: "Verified" | "Suspended") {
  const provider = demoStore.providers.find((item) => item.id === providerId);
  if (!provider) return null;
  provider.status = status;
  addActivity(`Admin ${status.toLowerCase()} ${provider.name}`, `${provider.type} · ${provider.registrationReference}`, "admin");
  return provider;
}

function inviteDemoStaff(input: { name: string; email: string; role: string }) {
  const staff: StaffMember = { id: id("staff"), ...input, status: "Invited", createdAt: now() };
  demoStore.staff.unshift(staff);
  addActivity(`Invited ${staff.name} to the institution portal`, `${staff.role} · demo invitation`, "institution");
  return staff;
}

function updateDemoUser(userId: string, status: "Active" | "Suspended") {
  const user = demoStore.users.find((item) => item.id === userId);
  if (!user) return null;
  user.status = status;
  addActivity(`Admin set ${user.name} to ${status.toLowerCase()}`, `${user.role} · demo account`, "admin");
  return user;
}

function updateDemoProfile(patch: Partial<Profile>) {
  Object.assign(demoStore.profile, patch);
  addActivity("Health profile updated", `${demoStore.profile.fullName} · demo profile`, "profile");
  return demoStore.profile;
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function registerDemoUser(input: { name: string; email: string; role: Role }) {
  const name = str(input.name);
  const email = normalizeEmail(input.email);
  if (!name) throw new Error("Full name is required");
  if (!email) throw new Error("Email is required");
  if (demoStore.users.some((user) => user.email.toLowerCase() === email)) {
    throw new Error("An account with this email already exists");
  }

  const user: UserAccount = {
    id: id("user"),
    name,
    email,
    role: input.role,
    status: "Active",
    createdAt: now(),
  };
  demoStore.users.unshift(user);
  demoStore.currentUserId = user.id;
  demoStore.role = input.role;

  if (input.role === "patient") {
    demoStore.profile.fullName = name;
    demoStore.profile.role = "patient";
  }

  addAudit("account_registered", user.id, null, { email, role: input.role, demo: true });
  addActivity(`New demo account created for ${name}`, `${input.role} · demo registration`, "auth");
  return user;
}

function loginDemoUser(inputEmail: string) {
  const email = normalizeEmail(inputEmail);
  if (!email) throw new Error("Email is required");
  const user = demoStore.users.find((item) => item.email.toLowerCase() === email);
  if (!user) throw new Error("No demo account found for that email");
  if (user.status === "Suspended") throw new Error("This demo account is suspended");

  demoStore.currentUserId = user.id;
  demoStore.role = user.role;
  addAudit("login", user.id, null, { email: user.email, role: user.role, demo: true });
  addActivity(`${user.name} signed in`, `${user.role} · demo session`, "auth");
  return user;
}

function logoutDemoUser() {
  const user = demoStore.users.find((item) => item.id === demoStore.currentUserId);
  demoStore.currentUserId = null;
  addAudit("logout", user?.id ?? "anonymous", null, { demo: true });
  return { message: "Signed out of the demo" };
}

export function applyAction(action: string, payload: Record<string, unknown> = {}) {
  switch (action) {
    case "switchRole": {
      const role = str(payload.role) as Role;
      if (!["patient", "provider", "institution", "admin"].includes(role)) throw new Error("Invalid demo role");
      demoStore.role = role;
      return { message: `Switched to ${role} workspace` };
    }
    case "registerUser": {
      const role = str(payload.role) as Role;
      if (!["patient", "provider", "institution"].includes(role)) {
        throw new Error("Admin accounts cannot be self-registered in the demo");
      }
      const user = registerDemoUser({
        name: str(payload.name),
        email: str(payload.email),
        role,
      });
      return { user, message: `Welcome to MediTrail, ${user.name}` };
    }
    case "loginUser": {
      const user = loginDemoUser(str(payload.email));
      return { user, message: `Signed in as ${user.name}` };
    }
    case "logoutUser":
      return logoutDemoUser();
    case "updateProfile":
      return { profile: updateDemoProfile({
        fullName: str(payload.fullName) || demoStore.profile.fullName,
        phone: str(payload.phone) || demoStore.profile.phone,
        location: str(payload.location) || demoStore.profile.location,
        bloodGroup: str(payload.bloodGroup) || demoStore.profile.bloodGroup,
        allergies: str(payload.allergies) || demoStore.profile.allergies,
      }) };
    case "createRecord": {
      const origin = (["patient", "provider", "institution"].includes(str(payload.origin)) ? str(payload.origin) : "patient") as "patient" | "provider" | "institution";
      const record = createDemoRecord({
        title: str(payload.title),
        category: str(payload.category, "Other"),
        recordDate: str(payload.recordDate, new Date().toISOString().slice(0, 10)),
        sourceLabel: str(payload.sourceLabel, "Patient upload"),
        storagePath: str(payload.storagePath, "demo/private/new.pdf"),
        contentHash: str(payload.contentHash),
        patientId: str(payload.patientId) || undefined,
        status: (str(payload.status) as RecordStatus) || undefined,
        origin,
      });
      return { record, message: "Record added to the demo vault" };
    }
    case "createPermission": {
      const permission = createDemoPermission({
        granteeId: str(payload.granteeId),
        purpose: str(payload.purpose),
        scope: str(payload.scope, "Selected records"),
        recordIds: stringArray(payload.recordIds),
        days: num(payload.days, 7),
      });
      return { permission, message: "Demo permission created" };
    }
    case "revokePermission": {
      const permission = revokeDemoPermission(str(payload.permissionId));
      if (!permission) throw new Error("Permission not found");
      return { permission, message: "Demo permission revoked" };
    }
    case "verifyRecord": {
      const result = verifyDemoRecord(str(payload.recordId), str(payload.computedHash));
      return { result, message: result.message };
    }
    case "createProof": {
      const reference = createDemoProof(str(payload.recordId) || null);
      return { reference, message: "No transaction submitted — demo only" };
    }
    case "createRequest": {
      const request = createDemoRequest({
        providerId: str(payload.providerId),
        providerName: str(payload.providerName),
        patientId: demoPatientId,
        patientName: demoStore.profile.fullName,
        purpose: str(payload.purpose, "Consultation"),
        scope: str(payload.scope, "Selected records"),
      });
      return { request, message: "Demo access request submitted" };
    }
    case "respondRequest": {
      const status = str(payload.status) === "Approved" ? "Approved" : "Declined";
      const request = respondDemoRequest(str(payload.requestId), status);
      if (!request) throw new Error("Request not found");
      return { request, message: `Request ${status.toLowerCase()}` };
    }
    case "createSubmission": {
      const submission = createDemoSubmission({
        title: str(payload.title),
        category: str(payload.category, "Laboratory"),
        recordDate: str(payload.recordDate, new Date().toISOString().slice(0, 10)),
        patientName: str(payload.patientName, "David Johnson"),
        sourceLabel: str(payload.sourceLabel, "HealthFirst Diagnostics"),
        contentHash: str(payload.contentHash),
      });
      return { submission, message: "Demo submission created" };
    }
    case "reviewSubmission": {
      const status = str(payload.status) === "Verified" ? "Verified" : "Rejected";
      const submission = reviewDemoSubmission(str(payload.submissionId), status);
      if (!submission) throw new Error("Submission not found");
      return { submission, message: `Submission ${status.toLowerCase()}` };
    }
    case "createProviderApplication": {
      const provider = createDemoProvider({
        name: str(payload.name),
        type: str(payload.type, "Clinic"),
        registrationReference: str(payload.registrationReference, "DEMO-REF"),
        location: str(payload.location, "Nigeria"),
      });
      return { provider, message: "Provider application submitted for review" };
    }
    case "reviewProvider": {
      const status = str(payload.status) === "Suspended" ? "Suspended" : "Verified";
      const provider = reviewDemoProvider(str(payload.providerId), status);
      if (!provider) throw new Error("Provider not found");
      return { provider, message: `Provider ${status.toLowerCase()}` };
    }
    case "inviteStaff": {
      const staff = inviteDemoStaff({
        name: str(payload.name),
        email: str(payload.email),
        role: str(payload.role, "Verifier"),
      });
      return { staff, message: "Demo staff invitation created" };
    }
    case "updateUser": {
      const status = str(payload.status) === "Suspended" ? "Suspended" : "Active";
      const user = updateDemoUser(str(payload.userId), status);
      if (!user) throw new Error("User not found");
      return { user, message: `User ${status.toLowerCase()}` };
    }
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}
