"use client";

import { useState, type FormEvent } from "react";
import { useApp } from "../app-context";
import { Button, Card, EmptyState, Pill, Stat, Status } from "../ui";
import { formatDate } from "../../lib/format";
import { hashFile } from "../../lib/hash";
import { ActivityPanel, RecordTable, VerificationPanel } from "./shared";

export function ProviderOverview() {
  const { state } = useApp();
  const requests = state?.requests ?? [];
  const records = state?.records ?? [];
  const permissions = state?.permissions ?? [];
  const currentUser = (state?.users ?? []).find((user) => user.id === state?.currentUserId);
  const providerName = currentUser?.name ?? "Dr. Amara Okafor";

  return (
    <div className="space-y-5">
      <Card title={providerName} subtitle="Provider workspace · verified demo account" action={<Pill>Verified demo provider</Pill>}>
        <p className="text-xs text-muted">Review access requests, contribute records, and check integrity references for authorised patients.</p>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Pending requests" value={requests.filter((request) => request.status === "Pending").length} note="Awaiting your review" tone="green" />
        <Stat label="My patients" value={permissions.filter((permission) => !permission.revokedAt).length} note="Active demo access" />
        <Stat label="Records submitted" value={records.filter((record) => record.sourceLabel === providerName).length} note="Provider contributions" />
        <Stat label="Verification checks" value={(state?.audit ?? []).filter((event) => event.action === "integrity_check").length} note="Demo integrity events" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Access requests" subtitle="Requests involving your demo provider account.">
          <div className="space-y-2">
            {requests.slice(0, 4).map((request) => (
              <div key={request.id} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-[#fbfcfb] p-3">
                <div>
                  <div className="text-xs font-extrabold text-forest">{request.patientName}</div>
                  <div className="text-[10px] text-muted">{request.purpose}</div>
                </div>
                <Status value={request.status} />
              </div>
            ))}
          </div>
        </Card>
        <Card title="Recent records" subtitle="Records currently in the demo vault.">
          <RecordTable records={records.slice(0, 4)} compact />
        </Card>
      </div>
      <ActivityPanel title="Provider activity" subtitle="All actions from this running demo." />
    </div>
  );
}

export function ProviderRequests() {
  const { state, dispatch } = useApp();
  const requests = state?.requests ?? [];
  const [busy, setBusy] = useState<string | null>(null);

  async function respond(requestId: string, status: "Approved" | "Declined") {
    setBusy(requestId);
    await dispatch("respondRequest", { requestId, status });
    setBusy(null);
  }

  return (
    <Card title="Access requests" subtitle="Approve or decline demo access requests. Approval creates a 7-day demo permission.">
      <div className="space-y-3">
        {requests.length === 0 ? <EmptyState>No requests yet.</EmptyState> : null}
        {requests.map((request) => (
          <div key={request.id} className="rounded-xl border border-line bg-[#fbfcfb] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold text-forest">{request.patientName}</div>
                <div className="mt-0.5 text-[10px] text-muted">{request.providerName} · {request.purpose}</div>
                <div className="mt-0.5 text-[10px] text-muted">{request.scope} · {formatDate(request.createdAt, true)}</div>
              </div>
              <Status value={request.status} />
            </div>
            {request.status === "Pending" ? (
              <div className="mt-3 flex gap-2 border-t border-line pt-3">
                <Button onClick={() => void respond(request.id, "Approved")} disabled={busy === request.id}>Approve</Button>
                <Button variant="danger" onClick={() => void respond(request.id, "Declined")} disabled={busy === request.id}>Decline</Button>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </Card>
  );
}

export function ProviderPatients() {
  const { state } = useApp();
  const permissions = (state?.permissions ?? []).filter((permission) => !permission.revokedAt);
  const records = state?.records ?? [];
  return (
    <Card title="My patients" subtitle="Patients with active demo consent permissions.">
      <div className="space-y-3">
        {permissions.map((permission) => (
          <div key={permission.id} className="rounded-xl border border-line bg-[#fbfcfb] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-forest">{state?.profile.fullName ?? "David Johnson"}</div>
                <div className="text-[10px] text-muted">Access granted to {permission.granteeId} · expires {formatDate(permission.expiresAt)}</div>
              </div>
              <Status value="Active" />
            </div>
            <div className="mt-3 border-t border-line pt-3">
              <div className="mb-2 text-[10px] font-extrabold uppercase tracking-wide text-muted">Visible records</div>
              {records.length ? (
                <div className="flex flex-wrap gap-2">
                  {records.map((record) => <span key={record.id} className="pill">{record.title}</span>)}
                </div>
              ) : <EmptyState>No records visible.</EmptyState>}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function ProviderAddRecord() {
  const { state, dispatch } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const patients = Array.from(new Set((state?.records ?? []).map((record) => record.patientId)));
  const currentUser = (state?.users ?? []).find((user) => user.id === state?.currentUserId);
  const providerName = currentUser?.name ?? "Dr. Amara Okafor";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    try {
      const title = String(data.get("title") ?? "");
      const recordDate = String(data.get("recordDate") ?? "");
      const sourceLabel = String(data.get("sourceLabel") ?? providerName);
      const contentHash = file ? await hashFile(file) : await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${title}|${recordDate}|${sourceLabel}`)).then((digest) => Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join(""));
      await dispatch("createRecord", {
        title,
        category: String(data.get("category") ?? "Consultation"),
        recordDate,
        sourceLabel,
        storagePath: `demo/private/${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`,
        contentHash,
        patientId: String(data.get("patientId") ?? patients[0] ?? "demo-patient"),
        status: "pending",
        origin: "provider",
      });
      form.reset();
      setFile(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Add medical record" subtitle="Provider submissions are marked pending until verification." action={<Pill>Requires active consent in production</Pill>}>
      <form className="grid gap-3 md:grid-cols-2" onSubmit={handleSubmit}>
        <div><span className="label">Patient</span><select className="input" name="patientId" defaultValue={patients[0] ?? "demo-patient"}>{patients.map((patient) => <option key={patient} value={patient}>{patient}</option>)}</select></div>
        <div><span className="label">Record title</span><input className="input" name="title" required placeholder="e.g. Follow-up consultation" /></div>
        <div><span className="label">Category</span><select className="input" name="category" defaultValue="Consultation"><option>Consultation</option><option>Laboratory</option><option>Prescription</option><option>Imaging</option></select></div>
        <div><span className="label">Date</span><input className="input" name="recordDate" type="date" required /></div>
        <div><span className="label">Source</span><input className="input" name="sourceLabel" defaultValue={providerName} /></div>
        <div><span className="label">Local file (optional)</span><input className="input" type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /></div>
        <div className="md:col-span-2"><Button type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit demo record"}</Button></div>
      </form>
    </Card>
  );
}

export function ProviderVerification() {
  return (
    <div className="space-y-4">
      <Card title="Verify record" subtitle="Compare a file or hash with the stored fingerprint.">
        <p className="text-[11px] text-muted">Integrity only — this does not verify clinical accuracy.</p>
      </Card>
      <VerificationPanel />
    </div>
  );
}

export function ProviderActivity() {
  return <ActivityPanel title="Provider activity log" subtitle="Demo actions across all workspaces." />;
}
