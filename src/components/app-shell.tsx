"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "./app-context";
import { AppModals } from "./modals";
import { Status } from "./ui";
import type { Role } from "../lib/types";
import { initials } from "../lib/format";
import { modeLabel } from "../lib/runtime";
import {
  PatientDashboard,
  PatientProfile,
  PatientProviders,
  PatientRecords,
  PatientSharing,
  PatientTimeline,
} from "./pages/patient";
import {
  ProviderActivity,
  ProviderAddRecord,
  ProviderOverview,
  ProviderPatients,
  ProviderRequests,
  ProviderVerification,
} from "./pages/provider";
import {
  InstitutionActivity,
  InstitutionOverview,
  InstitutionStaff,
  InstitutionSubmissions,
  InstitutionVerification,
} from "./pages/institution";
import { AdminAudit, AdminOverview, AdminPolicy, AdminProviders, AdminUsers } from "./pages/admin";
import { ActivityPanel, AuditPanel, VerificationPanel } from "./pages/shared";

const navByRole: Record<Role, Array<{ id: string; label: string; icon: string }>> = {
  patient: [
    { id: "patient-dashboard", label: "Overview", icon: "⌂" },
    { id: "records", label: "Medical records", icon: "▤" },
    { id: "timeline", label: "Health timeline", icon: "◷" },
    { id: "sharing", label: "Record sharing", icon: "⇄" },
    { id: "patient-providers", label: "Providers", icon: "✚" },
    { id: "verification", label: "Verification", icon: "◇" },
    { id: "activity", label: "Access history", icon: "☷" },
    { id: "profile", label: "Health profile", icon: "♙" },
  ],
  provider: [
    { id: "provider-dashboard", label: "Overview", icon: "⌂" },
    { id: "requests", label: "Access requests", icon: "↗" },
    { id: "patients", label: "My patients", icon: "♙" },
    { id: "add-record", label: "Add record", icon: "＋" },
    { id: "provider-verify", label: "Verify record", icon: "◇" },
    { id: "provider-activity", label: "Activity log", icon: "☷" },
  ],
  institution: [
    { id: "institution-dashboard", label: "Overview", icon: "⌂" },
    { id: "staff", label: "Staff accounts", icon: "♙" },
    { id: "submissions", label: "Submissions", icon: "▣" },
    { id: "institution-verify", label: "Verification", icon: "◇" },
    { id: "institution-activity", label: "Activity log", icon: "☷" },
  ],
  admin: [
    { id: "admin-dashboard", label: "Overview", icon: "⌂" },
    { id: "users", label: "Users", icon: "♙" },
    { id: "providers", label: "Provider review", icon: "✚" },
    { id: "audit", label: "Audit logs", icon: "◷" },
    { id: "policy", label: "Privacy / policy", icon: "⚙" },
  ],
};

const roleLabels: Record<Role, string> = {
  patient: "Patient",
  provider: "Provider",
  institution: "Hospital / Lab",
  admin: "Admin",
};

const workspaceLabels: Record<Role, string> = {
  patient: "Patient workspace",
  provider: "Provider workspace",
  institution: "Institution portal",
  admin: "Admin console",
};

const roleIcons: Record<Role, string> = {
  patient: "♙",
  provider: "✚",
  institution: "▣",
  admin: "⚙",
};

function pageMap(setPage: (page: string) => void): Record<string, ReactNode> {
  return {
    "patient-dashboard": <PatientDashboard onNavigate={setPage} />,
    records: <PatientRecords />,
    timeline: <PatientTimeline />,
    sharing: <PatientSharing />,
    "patient-providers": <PatientProviders />,
    verification: <VerificationPanel />,
    activity: <ActivityPanel title="Access history" subtitle="Patient-facing view of demo activity." />,
    profile: <PatientProfile />,
    "provider-dashboard": <ProviderOverview />,
    requests: <ProviderRequests />,
    patients: <ProviderPatients />,
    "add-record": <ProviderAddRecord />,
    "provider-verify": <ProviderVerification />,
    "provider-activity": <ProviderActivity />,
    "institution-dashboard": <InstitutionOverview />,
    staff: <InstitutionStaff />,
    submissions: <InstitutionSubmissions />,
    "institution-verify": <InstitutionVerification />,
    "institution-activity": <InstitutionActivity />,
    "admin-dashboard": <AdminOverview />,
    users: <AdminUsers />,
    providers: <AdminProviders />,
    audit: <AuditPanel />,
    policy: <AdminPolicy />,
  };
}

export function AppShell() {
  const { state, loading, toast, closeToast, dispatch, showToast } = useApp();
  const router = useRouter();
  const [page, setPage] = useState("patient-dashboard");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const role = state?.role ?? "patient";
  const canSwitchRoles = state?.canSwitchRoles !== false;
  const nav = navByRole[role];
  const pages = useMemo(() => pageMap(setPage), []);

  useEffect(() => {
    if (!nav.some((item) => item.id === page)) setPage(nav[0].id);
  }, [nav, page]);

  useEffect(() => {
    if (!loading && !state?.currentUserId) router.replace("/login");
  }, [loading, state?.currentUserId, router]);

  const currentUser = state?.users.find((user) => user.id === state.currentUserId);
  const pendingRequests = (state?.requests ?? []).filter((request) => request.status === "Pending").length;

  async function logout() {
    await dispatch("logoutUser");
    setPage("patient-dashboard");
    router.push("/login");
  }

  if (loading || !state) {
    return (
      <main className="grid min-h-screen place-items-center">
        <div style={{ textAlign: "center" }}>
          <div className="logo" style={{ margin: "0 auto" }}>M</div>
          <div style={{ marginTop: 12, fontSize: 10, fontWeight: 900, letterSpacing: "0.12em", color: "var(--muted)" }}>
            LOADING MEDITRAIL DEMO…
          </div>
        </div>
      </main>
    );
  }

  if (!state.currentUserId) {
    return null;
  }

  const current = nav.find((item) => item.id === page) ?? nav[0];
  const activePage = pages[page] ?? pages[nav[0].id];
  const name = currentUser?.name ?? roleLabels[role];
  const overviewPageId = nav[0].id;
  const isOverview = page === overviewPageId;

  function goToOverview() {
    setPage(overviewPageId);
    setNotificationsOpen(false);
  }

  function goToWelcome() {
    setNotificationsOpen(false);
    router.push("/welcome");
  }

  async function switchRole(nextRole: Role) {
    if (nextRole === role) return;
    if (!canSwitchRoles) {
      showToast("Role switching is limited to seeded demo accounts.");
      return;
    }
    const result = await dispatch("switchRole", { role: nextRole });
    if (!result.error) {
      setPage(navByRole[nextRole][0].id);
      showToast(`Switched to ${workspaceLabels[nextRole]}`);
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="logo">M</div>
          <div>
            <strong>MediTrail</strong>
            <small>YOUR HEALTH. YOUR HISTORY. EVERYWHERE.</small>
          </div>
        </div>

        <div className="nav-label">{canSwitchRoles ? "WORKSPACE · DEMO SWITCH" : "WORKSPACE"}</div>
        <div className="role-switch">
          {(Object.keys(navByRole) as Role[]).map((item) => (
            <button
              key={item}
              className={`role-btn ${item === role ? "active" : ""}`}
              onClick={() => void switchRole(item)}
              disabled={!canSwitchRoles && item !== role}
              title={!canSwitchRoles && item !== role ? "Only seeded demo accounts can switch roles" : undefined}
              type="button"
            >
              <span>
                {roleIcons[item]} {roleLabels[item]}
              </span>
              <span>{item === role ? "●" : "○"}</span>
            </button>
          ))}
        </div>

        <div className="nav-label">NAVIGATION</div>
        <nav className="nav">
          {nav.map((item) => (
            <button
              key={item.id}
              className={item.id === page ? "active" : ""}
              onClick={() => {
                setPage(item.id);
                setNotificationsOpen(false);
              }}
              type="button"
            >
              <span className="ico">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="side-bottom">
          <div className="secure">
            <b>♧ Secure health space</b>
            Demo records are fictional and stored in the local SQLite demo database. Medical files stay off-chain; only non-identifying proof references are simulated.
          </div>
          <div className="profile-mini">
            <div className="avatar">{initials(name)}</div>
            <div style={{ minWidth: 0 }}>
              <strong>{name}</strong>
              <small>{roleLabels[role]} · Demo account</small>
            </div>
          </div>
          <button className="textlink" style={{ marginTop: 8 }} onClick={() => void logout()} type="button">
            ↪ Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          <div className="crumb">
            <button className="crumb-btn" onClick={goToWelcome} title="Go to the welcome page" type="button">
              MediTrail
            </button>
            <span className="sep">/</span>
            <button className="crumb-btn" onClick={goToOverview} title={`Go to ${workspaceLabels[role]} overview`} type="button">
              {workspaceLabels[role]}
            </button>
            <span className="sep">/</span>
            <b>{current.label}</b>
          </div>
          <div className="top-actions">
            <button
              className={`iconbtn ${isOverview ? "is-muted" : ""}`}
              aria-label={isOverview ? "Already on workspace overview" : "Back to workspace overview"}
              title={isOverview ? "You are on the workspace overview" : `Back to ${workspaceLabels[role]} overview`}
              onClick={goToOverview}
              type="button"
            >
              ←
            </button>
            <button className="iconbtn" aria-label="Go to welcome page" title="Go to welcome page" onClick={goToWelcome} type="button">
              ⌂
            </button>
            <div className="network-chip">◇ SOLANA DEVNET · SIMULATED</div>
            <button
              className="iconbtn"
              aria-label="Notifications"
              onClick={() => setNotificationsOpen((open) => !open)}
              type="button"
            >
              ♧
            </button>
            {notificationsOpen ? (
              <div className="notifications show">
                <h4>Demo notifications</h4>
                <div className="notif">
                  <strong>{pendingRequests} pending access request{pendingRequests === 1 ? "" : "s"}</strong>
                  <small>Requests are simulated and visible in the provider workspace.</small>
                </div>
                <div className="notif">
                  <strong>{(state?.records ?? []).length} records in the demo vault</strong>
                  <small>All records are labelled test data and remain off-chain.</small>
                </div>
                <div className="notif">
                  <strong>Simulated Devnet proofs enabled</strong>
                  <small>No real blockchain transaction has been submitted.</small>
                </div>
              </div>
            ) : null}
            <div className="topuser">
              <div className="avatar">{initials(name)}</div>
              <span>{name}</span>
            </div>
            <button className="textlink" style={{ fontSize: 10, whiteSpace: "nowrap" }} onClick={() => void logout()} type="button">
              ↪ Sign out
            </button>
          </div>
        </div>

        <div className="notice" style={{ marginTop: 0, display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10 }}>
          <span>
            <b>DEMO DATA ONLY.</b> No real patient records, clinical verification or live blockchain transactions are used here.
          </span>
          <Status value={modeLabel} />
        </div>

        <div key={`${role}-${page}`} style={{ marginTop: 18 }}>
          {activePage}
        </div>

        <div className="footer">
          MediTrail prototype · Test data only · No real blockchain transactions or clinical verification performed · Concept and IP retained by Smartwaka Creative Nest
        </div>
      </main>

      <AppModals />

      {toast ? (
        <button className="toast show" onClick={closeToast} type="button">
          {toast}
        </button>
      ) : null}
    </div>
  );
}
