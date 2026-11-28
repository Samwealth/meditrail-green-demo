"use client";

import { useState, type FormEvent } from "react";
import { useApp } from "./app-context";
import { Button, Hash, Modal, Status } from "./ui";
import { formatDate, shortHash } from "../lib/format";
import { hashFile, sha256Hex } from "../lib/hash";
import type { Provider } from "../lib/types";

async function fingerprint(file: File | null, fallback: string) {
  return file ? hashFile(file) : sha256Hex(fallback);
}

export function AppModals() {
  const { state, modal, closeModal, dispatch, selectedRecordId, modalContext } = useApp();
  const [busy, setBusy] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const currentUser = (state?.users ?? []).find((user) => user.id === state?.currentUserId);
  const institutionName = currentUser?.name ?? "HealthFirst Diagnostics";

  if (!modal) return null;

  async function run(action: string, payload: Record<string, unknown>, reset?: () => void) {
    setBusy(true);
    const result = await dispatch(action, payload);
    setBusy(false);
    if (!result.error) {
      reset?.();
      closeModal();
    }
  }

  function onUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title") ?? "");
    const recordDate = String(data.get("recordDate") ?? "");
    const sourceLabel = String(data.get("sourceLabel") ?? "Patient upload");
    void fingerprint(uploadFile, `${title}|${recordDate}|${sourceLabel}`).then((contentHash) =>
      run("createRecord", {
        title,
        category: String(data.get("category") ?? "Other"),
        recordDate,
        sourceLabel,
        storagePath: `local-demo/${uploadFile?.name ?? "record.txt"}`,
        contentHash,
        origin: "patient",
      }, () => {
        form.reset();
        setUploadFile(null);
      }),
    );
  }

  function onShare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    void run("createPermission", {
      granteeId: String(data.get("granteeId") ?? ""),
      purpose: String(data.get("purpose") ?? ""),
      scope: String(data.get("scope") ?? "Selected records"),
      recordIds: data.getAll("recordIds").map(String),
      days: Number(data.get("days") ?? 7),
    }, () => form.reset());
  }

  function onRequestAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const provider = modalContext as Provider | null;
    void run("createRequest", {
      providerId: provider?.id ?? "prov-1",
      purpose: String(data.get("purpose") ?? "Consultation"),
      scope: String(data.get("scope") ?? "Selected records"),
    }, () => form.reset());
  }

  function onProviderApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    void run("createProviderApplication", {
      name: String(data.get("name") ?? ""),
      type: String(data.get("type") ?? "Clinic"),
      registrationReference: String(data.get("registrationReference") ?? ""),
      location: String(data.get("location") ?? "Nigeria"),
    }, () => form.reset());
  }

  function onInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    void run("inviteStaff", {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      role: String(data.get("role") ?? "Verifier"),
    }, () => form.reset());
  }

  function onSubmission(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title") ?? "");
    const recordDate = String(data.get("recordDate") ?? "");
    const sourceLabel = String(data.get("sourceLabel") ?? institutionName);
    void fingerprint(submissionFile, `${title}|${recordDate}|${sourceLabel}`).then((contentHash) =>
      run("createSubmission", {
        title,
        category: String(data.get("category") ?? "Laboratory"),
        recordDate,
        patientId: String(data.get("patientId") ?? ""),
        sourceLabel,
        contentHash,
      }, () => {
        form.reset();
        setSubmissionFile(null);
      }),
    );
  }

  const selectedRecord = (state?.records ?? []).find((record) => record.id === selectedRecordId);

  if (modal === "upload") {
    return (
      <Modal title="Upload medical record" description="Demo only. A local file is fingerprinted in your browser; only metadata and the hash are sent." onClose={closeModal}>
        <form className="space-y-3" onSubmit={onUpload}>
          <div><span className="label">Record title</span><input className="input" name="title" required placeholder="e.g. Complete Blood Count" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><span className="label">Category</span><select className="input" name="category" defaultValue="Laboratory"><option>Laboratory</option><option>Consultation</option><option>Prescription</option><option>Imaging</option><option>Other</option></select></div>
            <div><span className="label">Date</span><input className="input" name="recordDate" type="date" required /></div>
          </div>
          <div><span className="label">Source</span><input className="input" name="sourceLabel" defaultValue="Patient upload" /></div>
          <div><span className="label">Local file (optional)</span><input className="input" type="file" onChange={(event) => setUploadFile(event.target.files?.[0] ?? null)} /></div>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Adding…" : "Add to demo vault"}</Button>
        </form>
      </Modal>
    );
  }

  if (modal === "share") {
    return (
      <Modal title="Share records" description="Create a time-limited demo permission. Production access must be enforced on the backend." onClose={closeModal}>
        <form className="space-y-3" onSubmit={onShare}>
          <div><span className="label">Recipient</span><select className="input" name="granteeId" required defaultValue=""><option value="" disabled>Select recipient</option>{(state?.users ?? []).filter((user) => user.role === "provider" || user.role === "institution").map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select></div>
          <div><span className="label">Purpose</span><input className="input" name="purpose" required placeholder="Specialist consultation" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><span className="label">Scope</span><select className="input" name="scope" defaultValue="Selected records"><option>Selected records</option><option>All records</option></select></div>
            <div><span className="label">Duration</span><select className="input" name="days" defaultValue="7"><option value="1">1 day</option><option value="7">7 days</option><option value="30">30 days</option></select></div>
          </div>
          <div>
            <span className="label">Records</span>
            <div className="max-h-40 space-y-2 overflow-y-auto rounded-xl border border-line bg-[#fbfcfb] p-3">
              {(state?.records ?? []).map((record) => (
                <label key={record.id} className="flex items-center gap-2 text-[11px] font-bold text-[#4c5b52]">
                  <input type="checkbox" name="recordIds" value={record.id} /> {record.title}
                </label>
              ))}
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Creating…" : "Create demo permission"}</Button>
        </form>
      </Modal>
    );
  }

  if (modal === "requestAccess") {
    const provider = modalContext as Provider | null;
    return (
      <Modal title={`Request access from ${provider?.name ?? "provider"}`} description="Demo request. Approval is handled in the provider workspace." onClose={closeModal}>
        <form className="space-y-3" onSubmit={onRequestAccess}>
          <div><span className="label">Purpose</span><input className="input" name="purpose" defaultValue="Specialist consultation" required /></div>
          <div><span className="label">Scope</span><select className="input" name="scope" defaultValue="Selected records"><option>Selected records</option><option>All records</option></select></div>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Submitting…" : "Submit demo request"}</Button>
        </form>
      </Modal>
    );
  }

  if (modal === "providerApplication") {
    return (
      <Modal title="Apply as a provider" description="Demo application. Admin review happens in the admin workspace." onClose={closeModal}>
        <form className="space-y-3" onSubmit={onProviderApplication}>
          <div><span className="label">Name</span><input className="input" name="name" required placeholder="Dr. Jane Doe" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><span className="label">Type</span><select className="input" name="type" defaultValue="Clinic"><option>Clinic</option><option>Doctor</option><option>Hospital</option><option>Laboratory</option></select></div>
            <div><span className="label">Registration</span><input className="input" name="registrationReference" required placeholder="DEMO-REF" /></div>
          </div>
          <div><span className="label">Location</span><input className="input" name="location" defaultValue="Lagos, Nigeria" /></div>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Submitting…" : "Submit application"}</Button>
        </form>
      </Modal>
    );
  }

  if (modal === "inviteStaff") {
    return (
      <Modal title="Invite staff" description="Demo invitation. No email is sent." onClose={closeModal}>
        <form className="space-y-3" onSubmit={onInvite}>
          <div><span className="label">Name</span><input className="input" name="name" required /></div>
          <div><span className="label">Email</span><input className="input" name="email" type="email" required /></div>
          <div><span className="label">Role</span><select className="input" name="role" defaultValue="Verifier"><option>Verifier</option><option>Lab manager</option><option>Records officer</option></select></div>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Inviting…" : "Create demo invitation"}</Button>
        </form>
      </Modal>
    );
  }

  if (modal === "submission") {
    return (
      <Modal title="Report submission" description="Institution result submission. It stays pending until reviewed." onClose={closeModal}>
        <form className="space-y-3" onSubmit={onSubmission}>
          <div><span className="label">Title</span><input className="input" name="title" required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><span className="label">Category</span><select className="input" name="category" defaultValue="Laboratory"><option>Laboratory</option><option>Consultation</option><option>Imaging</option></select></div>
            <div><span className="label">Date</span><input className="input" name="recordDate" type="date" required /></div>
          </div>
          <div><span className="label">Patient name</span><select className="input" name="patientId" required defaultValue=""><option value="" disabled>Select patient</option>{(state?.users ?? []).filter((user) => user.role === "patient").map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select></div>
          <div><span className="label">Source</span><input className="input" name="sourceLabel" defaultValue={institutionName} /></div>
          <div><span className="label">Local file (optional)</span><input className="input" type="file" onChange={(event) => setSubmissionFile(event.target.files?.[0] ?? null)} /></div>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Submitting…" : "Create demo submission"}</Button>
        </form>
      </Modal>
    );
  }

  if (modal === "recordDetails" && selectedRecord) {
    return (
      <Modal title={selectedRecord.title} description="Demo record metadata. No clinical document is stored in this prototype." onClose={closeModal}>
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2"><span className="text-[11px] text-muted">Status</span><Status value={selectedRecord.status} /></div>
          <div className="flex items-center justify-between gap-2"><span className="text-[11px] text-muted">Category</span><span className="text-[11px] font-extrabold text-forest">{selectedRecord.category}</span></div>
          <div className="flex items-center justify-between gap-2"><span className="text-[11px] text-muted">Date</span><span className="text-[11px] font-extrabold text-forest">{formatDate(selectedRecord.recordDate)}</span></div>
          <div className="flex items-center justify-between gap-2"><span className="text-[11px] text-muted">Source</span><span className="text-[11px] font-extrabold text-forest">{selectedRecord.sourceLabel}</span></div>
          <div><span className="label">SHA-256 fingerprint</span><Hash>{selectedRecord.contentHash}</Hash></div>
          <div><span className="label">Proof reference</span><div className="text-[11px] font-extrabold text-green">{selectedRecord.proofReference ?? "Not generated"}</div></div>
          <Button variant="secondary" className="w-full" onClick={closeModal}>Close</Button>
        </div>
      </Modal>
    );
  }

  return null;
}
