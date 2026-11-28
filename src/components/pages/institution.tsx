"use client";

import { useState } from "react";
import { useApp } from "../app-context";
import { Button, Card, EmptyState, Pill, Stat, Status } from "../ui";
import { formatDate } from "../../lib/format";
import { ActivityPanel, VerificationPanel } from "./shared";

export function InstitutionOverview() {
  const { state, openModal } = useApp();
  const submissions = state?.submissions ?? [];
  const staff = state?.staff ?? [];
  const currentUser = (state?.users ?? []).find((user) => user.id === state?.currentUserId);
  const institutionName = currentUser?.name ?? "HealthFirst Diagnostics";
  return (
    <div className="space-y-5">
      <Card title={institutionName} subtitle="Hospital / laboratory portal · verified demo institution" action={<Pill>Institution workspace</Pill>}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="text-xs text-muted">Submit results, manage staff accounts and verify record references.</p>
          <Button onClick={() => openModal("submission")}>＋ Report submission</Button>
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Submissions" value={submissions.length} note="Lab and hospital results" />
        <Stat label="Pending verification" value={submissions.filter((item) => item.status === "Pending verification").length} note="Awaiting review" tone="green" />
        <Stat label="Staff accounts" value={staff.length} note="Demo access" />
        <Stat label="Verified submissions" value={submissions.filter((item) => item.status === "Verified").length} note="Added to vault" />
      </div>
      <ActivityPanel title="Institution activity" subtitle="Demo actions from this running instance." />
    </div>
  );
}

export function InstitutionStaff() {
  const { state, openModal } = useApp();
  const staff = state?.staff ?? [];
  return (
    <Card title="Staff accounts" subtitle="Invite demo staff to the institution portal." action={<Button onClick={() => openModal("inviteStaff")}>＋ Invite staff</Button>}>
      <div className="overflow-x-auto">
        <table className="table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Invited</th></tr></thead>
          <tbody>
            {staff.map((member) => (
              <tr key={member.id}>
                <td className="font-extrabold text-forest">{member.name}</td>
                <td className="text-muted">{member.email}</td>
                <td className="text-muted">{member.role}</td>
                <td><Status value={member.status} /></td>
                <td className="text-muted">{formatDate(member.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function InstitutionSubmissions() {
  const { state, dispatch, openModal } = useApp();
  const submissions = state?.submissions ?? [];
  const [busy, setBusy] = useState<string | null>(null);

  async function review(submissionId: string, status: "Verified" | "Rejected") {
    setBusy(submissionId);
    await dispatch("reviewSubmission", { submissionId, status });
    setBusy(null);
  }

  return (
    <Card title="Record submissions" subtitle="Review lab and hospital submissions. Verified items are added to the patient vault." action={<Button onClick={() => openModal("submission")}>＋ Report submission</Button>}>
      <div className="space-y-3">
        {submissions.length === 0 ? <EmptyState>No submissions yet.</EmptyState> : null}
        {submissions.map((submission) => (
          <div key={submission.id} className="rounded-xl border border-line bg-[#fbfcfb] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold text-forest">{submission.title}</div>
                <div className="text-[10px] text-muted">{submission.patientName} · {submission.category} · {formatDate(submission.recordDate)}</div>
                <div className="mt-1 font-mono text-[9px] text-muted">{submission.contentHash.slice(0, 24)}…</div>
              </div>
              <Status value={submission.status} />
            </div>
            {submission.status === "Pending verification" ? (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                <Button onClick={() => void review(submission.id, "Verified")} disabled={busy === submission.id}>Verify & add to vault</Button>
                <Button variant="danger" onClick={() => void review(submission.id, "Rejected")} disabled={busy === submission.id}>Reject</Button>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </Card>
  );
}

export function InstitutionVerification() {
  return (
    <div className="space-y-4">
      <Card title="Verify a record" subtitle="Institution integrity check and simulated Devnet proof.">
        <p className="text-[11px] text-muted">Verification proves fingerprint integrity only, not clinical correctness.</p>
      </Card>
      <VerificationPanel />
    </div>
  );
}

export function InstitutionActivity() {
  return <ActivityPanel title="Institution activity log" subtitle="Demo actions across all workspaces." />;
}
