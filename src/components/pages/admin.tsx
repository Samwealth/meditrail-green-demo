"use client";

import { useState } from "react";
import { useApp } from "../app-context";
import { Button, Card, Pill, Stat, Status } from "../ui";
import { formatDate } from "../../lib/format";
import { AuditPanel } from "./shared";

export function AdminOverview() {
  const { state } = useApp();
  return (
    <div className="space-y-5">
      <Card title="Admin overview" subtitle="Platform review, users, providers and audit references." action={<Pill>Admin workspace</Pill>}>
        <p className="text-xs text-muted">Demo-only controls. Production authorisation must be enforced server-side.</p>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Users" value={state?.users.length ?? 0} note="Demo accounts" />
        <Stat label="Providers" value={state?.providers.length ?? 0} note="Verified and pending" />
        <Stat label="Pending review" value={(state?.providers ?? []).filter((provider) => provider.status === "Pending").length} note="Applications" tone="green" />
        <Stat label="Audit events" value={state?.audit.length ?? 0} note="Access and consent" />
      </div>
    </div>
  );
}

export function AdminUsers() {
  const { state, dispatch } = useApp();
  const users = state?.users ?? [];
  const [busy, setBusy] = useState<string | null>(null);

  async function update(userId: string, status: "Active" | "Suspended") {
    setBusy(userId);
    await dispatch("updateUser", { userId, status });
    setBusy(null);
  }

  return (
    <Card title="Users" subtitle="Suspend or reactivate demo accounts.">
      <div className="overflow-x-auto">
        <table className="table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th /></tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td className="font-extrabold text-forest">{user.name}</td>
                <td className="text-muted">{user.email}</td>
                <td className="text-muted">{user.role}</td>
                <td><Status value={user.status} /></td>
                <td className="text-muted">{formatDate(user.createdAt)}</td>
                <td>
                  <Button variant="danger" onClick={() => void update(user.id, user.status === "Active" ? "Suspended" : "Active")} disabled={busy === user.id}>
                    {user.status === "Active" ? "Suspend" : "Activate"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function AdminProviders() {
  const { state, dispatch } = useApp();
  const providers = state?.providers ?? [];
  const [busy, setBusy] = useState<string | null>(null);

  async function review(providerId: string, status: "Verified" | "Suspended") {
    setBusy(providerId);
    await dispatch("reviewProvider", { providerId, status });
    setBusy(null);
  }

  return (
    <Card title="Provider review" subtitle="Approve or suspend demo providers and institutions.">
      <div className="overflow-x-auto">
        <table className="table">
          <thead><tr><th>Name</th><th>Type</th><th>Registration</th><th>Location</th><th>Status</th><th /></tr></thead>
          <tbody>
            {providers.map((provider) => (
              <tr key={provider.id}>
                <td className="font-extrabold text-forest">{provider.name}</td>
                <td className="text-muted">{provider.type}</td>
                <td className="font-mono text-[10px] text-muted">{provider.registrationReference}</td>
                <td className="text-muted">{provider.location}</td>
                <td><Status value={provider.status} /></td>
                <td>
                  {provider.status === "Pending" ? (
                    <Button onClick={() => void review(provider.id, "Verified")} disabled={busy === provider.id}>Verify</Button>
                  ) : provider.status === "Verified" ? (
                    <Button variant="danger" onClick={() => void review(provider.id, "Suspended")} disabled={busy === provider.id}>Suspend</Button>
                  ) : (
                    <Button variant="secondary" onClick={() => void review(provider.id, "Verified")} disabled={busy === provider.id}>Restore</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function AdminAudit() {
  return <AuditPanel title="Audit logs" subtitle="All demo record, consent, verification and proof actions." />;
}

export function AdminPolicy() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Privacy and data policy" subtitle="Demo posture for review.">
        <ul className="space-y-2 text-[11px] leading-relaxed text-muted">
          <li>• Medical files remain off-chain in private encrypted storage in a production deployment.</li>
          <li>• The database stores metadata, private storage paths, consent rules and audit references.</li>
          <li>• The blockchain stores only non-identifying proof references and hashes.</li>
          <li>• No patient name, diagnosis, prescription or phone number is written on-chain.</li>
        </ul>
      </Card>
      <Card title="Compliance reminders" subtitle="Required before real patient data.">
        <ul className="space-y-2 text-[11px] leading-relaxed text-muted">
          <li>• Backend must enforce consent, role checks and audit logging.</li>
          <li>• Provider credentials require a real Nigerian verification source.</li>
          <li>• Encryption key ownership and recovery must be formally decided.</li>
          <li>• Retention, redaction and cross-border transfer rules need legal review.</li>
        </ul>
      </Card>
    </div>
  );
}
