export type Role = "patient" | "provider" | "institution" | "admin";

export type RecordStatus = "verified" | "uploaded" | "pending" | "failed";

export interface RecordItem {
  id: string;
  patientId: string;
  title: string;
  category: string;
  recordDate: string;
  sourceLabel: string;
  storagePath: string;
  contentHash: string;
  proofReference: string | null;
  status: RecordStatus;
  createdAt: string;
}

export interface Permission {
  id: string;
  patientId: string;
  granteeId: string;
  purpose: string;
  scope: string;
  recordIds: string[];
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  actorId: string;
  recordId: string | null;
  action: string;
  metadata: Record<string, unknown>;
  proofReference?: string | null;
  createdAt: string;
}

export interface Activity {
  id: string;
  title: string;
  detail: string;
  kind: "upload" | "share" | "verification" | "provider" | "institution" | "admin" | "proof" | "request" | "profile" | "auth";
  createdAt: string;
}

export interface Provider {
  id: string;
  name: string;
  type: string;
  registrationReference: string;
  location: string;
  status: "Verified" | "Pending" | "Suspended";
  createdAt: string;
}

export interface AccessRequest {
  id: string;
  providerId: string;
  providerName: string;
  patientId: string;
  patientName: string;
  purpose: string;
  scope: string;
  status: "Pending" | "Approved" | "Declined";
  createdAt: string;
}

export interface Submission {
  id: string;
  institutionId: string;
  institutionName: string;
  patientId: string;
  patientName: string;
  title: string;
  category: string;
  recordDate: string;
  sourceLabel: string;
  contentHash: string;
  status: "Pending verification" | "Verified" | "Rejected";
  createdAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "Active" | "Invited" | "Suspended";
  createdAt: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "Active" | "Suspended";
  createdAt: string;
}

export interface Profile {
  id: string;
  fullName: string;
  role: Role;
  healthId: string;
  phone: string;
  location: string;
  bloodGroup: string;
  allergies: string;
  createdAt: string;
}

export interface AppState {
  role: Role;
  currentUserId: string | null;
  canSwitchRoles?: boolean;
  profile: Profile;
  records: RecordItem[];
  permissions: Permission[];
  audit: AuditEvent[];
  activities: Activity[];
  providers: Provider[];
  requests: AccessRequest[];
  submissions: Submission[];
  staff: StaffMember[];
  users: UserAccount[];
}

export interface VerifyResult {
  status: string;
  message: string;
  proofReference?: string | null;
}

export interface ProofResult {
  reference: string;
  network: string;
  simulated: boolean;
  message: string;
}
