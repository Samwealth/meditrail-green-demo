"use client";

import { useState, type FormEvent } from "react";
import { useApp } from "../app-context";
import { Button, Card, EmptyState, Pill, Stat, Status } from "../ui";
import { formatDate, initials } from "../../lib/format";
import { RecordTable } from "./shared";

export function PatientDashboard({ onNavigate }: { onNavigate: (page: string) => void }) {
  const { state, openModal, showToast } = useApp();
  const records = state?.records ?? [];
  const permissions = state?.permissions ?? [];
  const verified = records.filter((record) => record.status === "verified").length;
  const fullName = state?.profile.fullName ?? "David Johnson";
  const firstName = fullName.split(" ")[0];
  const avatar = initials(fullName);
  const providers = state?.providers ?? [];
  const appointments = [
    {
      name: providers[0]?.name ?? "Dr. Amara Okafor",
      detail: "General Medical Checkup",
      time: "Today, 3:30 – 4:30 PM",
      tone: "",
    },
    {
      name: providers[1]?.name ?? "Dr. Michael White",
      detail: "Follow-up Consultation",
      time: "Tomorrow, 10:00 – 10:30 AM",
      tone: "alt",
    },
    {
      name: providers[2]?.name ?? "HealthFirst Diagnostics",
      detail: "Laboratory review",
      time: "Friday, 9:00 – 9:30 AM",
      tone: "third",
    },
  ];
  const medicationDays = ["Mon", "Tue", "Wed", "Thu", "Fri"];

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div className="heading">
        <div>
          <div className="eyebrow">Patient dashboard</div>
          <h1>A patient journey through MediTrail</h1>
          <p>Your health history, appointments and medication in one patient-controlled demo space.</p>
        </div>
        <Pill>Demo interface</Pill>
      </div>

      <div className="hero">
        <div>
          <span className="hero-label">WELCOME BACK</span>
          <h2>Good morning, {firstName}</h2>
          <p>Your health journey, connected wherever you receive care.</p>
          <div className="quick-actions">
            <Button className="small" onClick={() => openModal("upload")}>＋ Upload record</Button>
            <Button variant="secondary" className="small" onClick={() => openModal("share")}>⇄ Share records</Button>
          </div>
        </div>
        <div className="hero-actions">
          <div className="hero-avatar">{avatar}</div>
        </div>
      </div>

      <div className="grid four-col">
        <Stat label="Records" value={String(records.length).padStart(2, "0")} note="In your vault" />
        <Stat label="Verified sources" value={String(verified).padStart(2, "0")} note="Demo verified" tone="green" />
        <Stat label="Active access" value={String(permissions.filter((permission) => !permission.revokedAt).length).padStart(2, "0")} note="Patient-controlled" />
        <Stat label="Health ID" value={state?.profile.healthId ?? "—"} note="Demo identifier" />
      </div>

      <div className="patient-panels">
        <section className="phone-panel">
          <div className="phone-head">
            <div className="phone-back">‹</div>
            <div>
              <b>My Appointments</b>
              <small>Manage your upcoming visits</small>
            </div>
            <span className="phone-dots">•••</span>
          </div>
          <div className="phone-tabs">
            <span className="selected">Today</span>
            <span>Upcoming</span>
            <span>Past</span>
          </div>
          <div className="phone-search">⌕ <span>Search appointments...</span><span className="filter-icon">☷</span></div>
          <div className="panel-caption">
            ALL APPOINTMENTS
            <button onClick={() => onNavigate("patient-providers")} type="button">See all</button>
          </div>
          {appointments.map((item, index) => (
            <div className="appointment-item" key={`${item.name}-${index}`}>
              <div className={`doctor-avatar ${item.tone}`}>{initials(item.name)}</div>
              <div className="appointment-copy">
                <b>{item.name}</b>
                <small>{item.detail}</small>
                <small>{item.time}</small>
              </div>
              <button
                className="call-dot"
                onClick={() => showToast("Demo calling is not enabled.")}
                type="button"
                aria-label={`Call ${item.name}`}
              >
                ☎
              </button>
            </div>
          ))}
          <button className="panel-action" onClick={() => onNavigate("patient-providers")} type="button">
            View healthcare providers →
          </button>
        </section>

        <section className="phone-panel health-panel">
          <div className="phone-head dark-head">
            <div className="phone-back">‹</div>
            <div>
              <b>Health Record Overview</b>
              <small>Showing your health history</small>
            </div>
            <span className="phone-dots">•••</span>
          </div>
          <div className="health-graph">
            <div className="graph-caption">YOUR HEALTH ACTIVITY <span>↗</span></div>
            <svg viewBox="0 0 320 145" role="img" aria-label="Illustrative health record activity graph">
              <defs>
                <linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#9ad92a" stopOpacity=".5" />
                  <stop offset="1" stopColor="#9ad92a" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 112 C25 110 35 75 63 83 S96 118 124 82 S165 73 188 56 S230 67 250 35 S290 48 320 12 L320 145 L0 145Z" fill="url(#areaFill)" />
              <path d="M0 112 C25 110 35 75 63 83 S96 118 124 82 S165 73 188 56 S230 67 250 35 S290 48 320 12" fill="none" stroke="#a6df36" strokeWidth="3" strokeLinecap="round" />
              <circle cx="63" cy="83" r="5" fill="#a6df36" stroke="#fff" strokeWidth="2" />
              <circle cx="188" cy="56" r="5" fill="#a6df36" stroke="#fff" strokeWidth="2" />
              <circle cx="250" cy="35" r="5" fill="#a6df36" stroke="#fff" strokeWidth="2" />
            </svg>
            <div className="graph-range">
              <span>Daily</span><span>Weekly</span><span>Monthly</span><span>Yearly</span><span>All</span>
            </div>
          </div>
          <div className="health-summary">
            <div>
              <small>YOUR HEALTH RECORDS</small>
              <b>{String(records.length).padStart(2, "0")} <span>records</span></b>
            </div>
            <div>
              <small>VERIFIED SOURCES</small>
              <b>{String(verified).padStart(2, "0")} <span>providers</span></b>
            </div>
          </div>
          <div className="health-links">
            <button onClick={() => onNavigate("records")} type="button">▤ Medical records <b>→</b></button>
            <button onClick={() => onNavigate("timeline")} type="button">◷ Health timeline <b>→</b></button>
            <button onClick={() => onNavigate("sharing")} type="button">⇄ Shared access <b>→</b></button>
          </div>
        </section>

        <section className="phone-panel medication-panel">
          <div className="med-head">
            <div className="phone-back">‹</div>
            <div>
              <span>YOUR HEALTH</span>
              <h3>Current Medications</h3>
            </div>
            <span className="phone-dots">•••</span>
          </div>
          <div className="med-tabs">
            <span className="on">All</span><span>Antibiotics</span><span>Antacids</span><span>Others</span>
          </div>
          <div className="med-legend">
            <span><i /> Amoxicillin</span><span><i /> Vitamin C</span><span><i /> Aspirin</span>
          </div>
          <div className="med-table">
            <div className="med-row med-labels"><span /><span>AM</span><span>Noon</span><span>PM</span></div>
            {medicationDays.map((day, index) => (
              <div className="med-row" key={day}>
                <span>{day}</span>
                <span className="med-dot grey">✓</span>
                <span className="med-dot lime">✓</span>
                <span className={`med-dot ${index % 2 === 0 ? "yellow" : "pink"}`}>✓</span>
              </div>
            ))}
          </div>
          <div className="med-foot">
            <div>
              <b>Medication history</b>
              <small>Illustrative demo data only</small>
            </div>
            <button onClick={() => onNavigate("records")} type="button" aria-label="View prescriptions">→</button>
          </div>
        </section>
      </div>

      <div className="two-col">
        <Card title="Recent medical records" action={<button className="textlink" onClick={() => onNavigate("records")} type="button">View all →</button>}>
          <div>
            {records.slice(0, 4).map((record) => (
              <div className="record" key={record.id}>
                <div className="docicon">{record.category === "Laboratory" ? "🧪" : record.category === "Consultation" ? "🩺" : record.category === "Prescription" ? "💊" : "▤"}</div>
                <div className="record-info">
                  <strong>{record.title}</strong>
                  <small>{record.sourceLabel} · {formatDate(record.recordDate)}</small>
                </div>
                <Status value={record.status} />
              </div>
            ))}
          </div>
        </Card>
        <Card title="Recent health activity" action={<button className="textlink" onClick={() => onNavigate("activity")} type="button">Full history →</button>}>
          <div className="timeline">
            {records.slice(0, 4).map((record) => (
              <div className="event" key={record.id}>
                <strong>{record.title}</strong>
                <small>{record.sourceLabel} · {formatDate(record.recordDate)}</small>
                <time>{record.status}</time>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function PatientRecords() {
  const { state, openModal } = useApp();
  const records = state?.records ?? [];
  return (
    <Card title="Medical records" subtitle="All records in your patient-controlled demo vault." action={<Button onClick={() => openModal("upload")}>＋ Upload record</Button>}>
      <RecordTable records={records} />
    </Card>
  );
}

export function PatientTimeline() {
  const { state } = useApp();
  const records = [...(state?.records ?? [])].sort((a, b) => b.recordDate.localeCompare(a.recordDate));
  return (
    <Card title="Health timeline" subtitle="A chronological view of your demo health history.">
      <div className="space-y-4">
        {records.map((record) => (
          <div key={record.id} className="relative flex gap-4 border-l border-[#d7e7dc] pl-5">
            <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-green" />
            <div className="mb-2 rounded-xl border border-line bg-[#fbfcfb] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-extrabold text-forest">{record.title}</div>
                <Status value={record.status} />
              </div>
              <div className="mt-1 text-[10px] text-muted">{record.category} · {record.sourceLabel} · {formatDate(record.recordDate)}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function PatientSharing() {
  const { state, dispatch, openModal } = useApp();
  const permissions = state?.permissions ?? [];
  const [busy, setBusy] = useState<string | null>(null);

  async function revoke(permissionId: string) {
    setBusy(permissionId);
    await dispatch("revokePermission", { permissionId });
    setBusy(null);
  }

  return (
    <Card title="Record sharing" subtitle="Grant, review and revoke time-limited access to your records." action={<Button onClick={() => openModal("share")}>＋ New permission</Button>}>
      <div className="space-y-3">
        {permissions.length === 0 ? <EmptyState>No demo permissions yet.</EmptyState> : null}
        {permissions.map((permission) => (
          <div key={permission.id} className="rounded-xl border border-line bg-[#fbfcfb] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-mint text-[10px] font-black text-green">{initials(permission.granteeId)}</div>
                <div>
                  <div className="text-xs font-extrabold text-forest">{permission.granteeId}</div>
                  <div className="text-[10px] text-muted">{permission.purpose} · {permission.scope}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Status value={permission.revokedAt ? "Revoked" : "Active"} />
                {!permission.revokedAt ? (
                  <Button variant="danger" onClick={() => void revoke(permission.id)} disabled={busy === permission.id}>
                    {busy === permission.id ? "Revoking…" : "Revoke"}
                  </Button>
                ) : null}
              </div>
            </div>
            <div className="mt-2 border-t border-line pt-2 text-[10px] text-muted">
              {permission.recordIds.length} selected record{permission.recordIds.length === 1 ? "" : "s"} · expires {formatDate(permission.expiresAt)}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function PatientProviders() {
  const { state, openModal } = useApp();
  const providers = state?.providers ?? [];
  return (
    <Card title="Healthcare providers" subtitle="Verified demo providers and pending applications." action={<Button variant="secondary" onClick={() => openModal("providerApplication")}>Apply as provider</Button>}>
      <div className="grid gap-3 md:grid-cols-2">
        {providers.map((provider) => (
          <div key={provider.id} className="rounded-xl border border-line bg-[#fbfcfb] p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-mint text-[10px] font-black text-green">{initials(provider.name)}</div>
                <div>
                  <div className="text-xs font-extrabold text-forest">{provider.name}</div>
                  <div className="text-[10px] text-muted">{provider.type} · {provider.location}</div>
                </div>
              </div>
              <Status value={provider.status} />
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
              <span className="font-mono text-[9px] text-muted">{provider.registrationReference}</span>
              <Button variant="secondary" onClick={() => openModal("requestAccess", undefined, provider)} disabled={provider.status !== "Verified"}>
                Request access
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function PatientProfile() {
  const { state, dispatch } = useApp();
  const profile = state?.profile;
  const [formKey, setFormKey] = useState(0);
  if (!profile) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = await dispatch("updateProfile", {
      fullName: String(data.get("fullName") ?? ""),
      phone: String(data.get("phone") ?? ""),
      location: String(data.get("location") ?? ""),
      bloodGroup: String(data.get("bloodGroup") ?? ""),
      allergies: String(data.get("allergies") ?? ""),
    });
    if (!result.error) setFormKey((key) => key + 1);
  }

  return (
    <Card title="Health profile" subtitle="Demo profile data. Update it to see activity and audit references change.">
      <form key={formKey} className="grid gap-3 md:grid-cols-2" onSubmit={handleSubmit}>
        <div><span className="label">Full name</span><input className="input" name="fullName" defaultValue={profile.fullName} /></div>
        <div><span className="label">Health ID</span><input className="input" value={profile.healthId} readOnly /></div>
        <div><span className="label">Phone</span><input className="input" name="phone" defaultValue={profile.phone} /></div>
        <div><span className="label">Location</span><input className="input" name="location" defaultValue={profile.location} /></div>
        <div><span className="label">Blood group</span><input className="input" name="bloodGroup" defaultValue={profile.bloodGroup} /></div>
        <div><span className="label">Allergies</span><input className="input" name="allergies" defaultValue={profile.allergies} /></div>
        <div className="md:col-span-2"><Button type="submit">Save demo profile</Button></div>
      </form>
    </Card>
  );
}
