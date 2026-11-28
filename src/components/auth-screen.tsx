"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "./app-context";
import { BrandMark, Button } from "./ui";
import { WelcomeArt } from "./welcome-art";
import { initials } from "../lib/format";
import type { Role } from "../lib/types";

type AuthMode = "login" | "register";

const roleLabels: Record<Role, string> = {
  patient: "Patient",
  provider: "Provider",
  institution: "Hospital / Lab",
  admin: "Admin",
};

export function AuthScreen({ mode = "login" }: { mode?: AuthMode }) {
  const router = useRouter();
  const { state, loading, dispatch, toast, closeToast } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<Array<{ id: string; name: string; email: string; role: Role }>>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const isLogin = mode === "login";

  useEffect(() => {
    if (!loading && state?.currentUserId) router.replace("/");
  }, [loading, state?.currentUserId, router]);

  useEffect(() => {
    let active = true;
    fetch("/api/demo-accounts")
      .then((response) => response.json())
      .then((data: { accounts?: Array<{ id: string; name: string; email: string; role: Role }> }) => {
        if (active) setDemoAccounts(data.accounts ?? []);
      })
      .catch(() => {
        if (active) setDemoAccounts([]);
      })
      .finally(() => {
        if (active) setAccountsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "");
    const password = String(data.get("password") ?? "");
    if (!password) {
      setError("Enter your demo password to continue.");
      return;
    }
    setBusy(true);
    setError(null);
    const result = await dispatch("loginUser", { email, password });
    setBusy(false);
    if (result.error) setError(String(result.error));
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = String(data.get("password") ?? "");
    const confirmPassword = String(data.get("confirmPassword") ?? "");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters for the demo password.");
      return;
    }
    setBusy(true);
    setError(null);
    const result = await dispatch("registerUser", {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      role: String(data.get("role") ?? "patient"),
      password,
    });
    setBusy(false);
    if (result.error) setError(String(result.error));
  }

  async function quickLogin(email: string) {
    setBusy(true);
    setError(null);
    const result = await dispatch("loginUser", { email, password: "demo1234" });
    setBusy(false);
    if (result.error) setError(String(result.error));
  }

  return (
    <main className="auth-shell">
      <div className="auth-wrap">
        <section className="auth-story">
          <BrandMark tone="light" size="lg" />

          <div className="mt-12 max-w-xl">
            <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.16em] text-lime">
              Demo health identity platform
            </span>
            <h1 className="mt-5 text-3xl font-black leading-[1.12] tracking-tight sm:text-4xl">
              One lifetime health record,
              <span className="block text-lime">wherever you receive care.</span>
            </h1>
            <p className="mt-4 max-w-md text-xs leading-relaxed text-white/75">
              Sign in or create a free demo account to explore the patient, provider, hospital/lab and admin workspaces.
            </p>
          </div>

          <WelcomeArt className="mt-5" />

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="auth-feature">
              <div className="text-lg text-lime">♙</div>
              <div className="mt-2 text-[10px] font-extrabold uppercase tracking-[0.08em] text-white">Patient controlled</div>
              <div className="mt-1 text-[10px] leading-relaxed text-white/65">Grant and revoke access to your records.</div>
            </div>
            <div className="auth-feature">
              <div className="text-lg text-mint">◇</div>
              <div className="mt-2 text-[10px] font-extrabold uppercase tracking-[0.08em] text-white">Integrity first</div>
              <div className="mt-1 text-[10px] leading-relaxed text-white/65">Hash checks and simulated Devnet proofs.</div>
            </div>
            <div className="auth-feature">
              <div className="text-lg text-lime">⇄</div>
              <div className="mt-2 text-[10px] font-extrabold uppercase tracking-[0.08em] text-white">Shared with consent</div>
              <div className="mt-1 text-[10px] leading-relaxed text-white/65">Every access request is recorded in the audit log.</div>
            </div>
            <div className="auth-feature">
              <div className="text-lg text-mint">◔</div>
              <div className="mt-2 text-[10px] font-extrabold uppercase tracking-[0.08em] text-white">Four workspaces</div>
              <div className="mt-1 text-[10px] leading-relaxed text-white/65">Switch roles inside one shareable demo link.</div>
            </div>
          </div>

          <div className="mt-auto pt-8">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-16 rounded-full bg-lime" />
              <span className="h-1.5 w-10 rounded-full bg-green" />
              <span className="h-1.5 flex-1 rounded-full bg-mint/50" />
            </div>
            <p className="mt-4 text-[10px] leading-relaxed text-white/55">
              DEMO ONLY · No real patient records or clinical verification. Passwords are salted and hashed on the server; no live blockchain transactions.
            </p>
          </div>
        </section>

        <section className="flex flex-col justify-center">
          <div className="auth-card">
            <div className="mb-6 flex items-center justify-between gap-3">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted">MediTrail / Demo access</span>
              <span className="status status-ok">Demo mode</span>
            </div>

            <div className="mb-6">
              <h2 className="text-2xl font-black tracking-tight text-forest">
                {isLogin ? "Welcome back" : "Create your demo account"}
              </h2>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                {isLogin
                  ? "Use a seeded account below or sign in with your registered demo email."
                  : "Pick a role and start exploring. Admin accounts are provisioned separately."}
              </p>
            </div>

            {error ? (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-[#f0d4d6] bg-[#fff4f5] px-3 py-2 text-[11px] font-bold text-[#b83b43]"
              >
                {error}
              </div>
            ) : null}

            {isLogin ? (
              <form className="space-y-4" onSubmit={handleLogin}>
                <div>
                  <label className="label" htmlFor="login-email">Email address</label>
                  <input
                    id="login-email"
                    className="input"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="joelmiracle96@gmail.com"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="login-password">Demo password</label>
                  <input
                    id="login-password"
                    className="input"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    placeholder="demo1234 for seeded accounts"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Signing in…" : "Sign in to demo"}
                </Button>
                <p className="text-center text-[10px] text-muted">
                  Primary demo login: <b className="text-forest">joelmiracle96@gmail.com</b> · password <b className="text-forest">demo1234</b>. Passwords are verified server-side.
                </p>
              </form>
            ) : (
              <form className="space-y-4" onSubmit={handleRegister}>
                <div>
                  <label className="label" htmlFor="register-name">Full name</label>
                  <input id="register-name" className="input" name="name" autoComplete="name" required placeholder="Your name" />
                </div>
                <div>
                  <label className="label" htmlFor="register-email">Email address</label>
                  <input
                    id="register-email"
                    className="input"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@example.ng"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="register-role">Account type</label>
                  <select id="register-role" className="input" name="role" defaultValue="patient">
                    <option value="patient">Patient</option>
                    <option value="provider">Provider</option>
                    <option value="institution">Hospital / Laboratory</option>
                  </select>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="register-password">Password</label>
                    <input
                      id="register-password"
                      className="input"
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      placeholder="8+ characters"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="register-confirm">Confirm password</label>
                    <input
                      id="register-confirm"
                      className="input"
                      name="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      placeholder="Repeat password"
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Creating account…" : "Create demo account"}
                </Button>
                <p className="text-center text-[10px] text-muted">
                  Your password is salted and hashed on the server. Plain-text passwords are never retained.
                </p>
              </form>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
              <span className="text-[11px] text-muted">
                {isLogin ? "New to MediTrail?" : "Already registered?"}
              </span>
              <Link className="auth-link" href={isLogin ? "/register" : "/login"}>
                {isLogin ? "Create an account →" : "Sign in instead →"}
              </Link>
            </div>

            <div className="mt-3 text-center">
              <Link className="auth-link" href="/welcome">
                ← Back to welcome page
              </Link>
            </div>

            {isLogin ? (
              <div className="mt-6">
                <div className="mb-2 text-[9px] font-extrabold uppercase tracking-[0.12em] text-muted">
                  Quick demo sign-in · password demo1234
                </div>
                {accountsLoading ? (
                  <div className="rounded-xl border border-dashed border-line bg-[#fbfcf8] p-4 text-center text-[10px] text-muted">
                    Loading demo accounts…
                  </div>
                ) : demoAccounts.length ? (
                  <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                    {demoAccounts.map((user) => (
                      <button
                        key={user.id}
                        className="flex w-full items-center gap-2 rounded-xl border border-line bg-[#fbfcf8] p-2 text-left transition hover:bg-mint disabled:opacity-50"
                        onClick={() => void quickLogin(user.email)}
                        disabled={busy}
                      >
                        <div className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-mint text-[9px] font-black text-forest">
                          {initials(user.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[11px] font-extrabold text-forest">{user.name}</div>
                          <div className="truncate text-[9px] text-muted">{user.email}</div>
                        </div>
                        <span className="pill shrink-0">{roleLabels[user.role]}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-line bg-[#fbfcf8] p-4 text-center text-[10px] text-muted">
                    No demo accounts available.
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6">
                <div className="mb-2 text-[9px] font-extrabold uppercase tracking-[0.12em] text-muted">What you can explore</div>
                <div className="grid gap-2">
                  {[
                    ["▤", "Upload and hash medical records"],
                    ["⇄", "Grant, revoke and audit record access"],
                    ["◇", "Verify fingerprints and simulate Solana proofs"],
                  ].map(([icon, label]) => (
                    <div key={label} className="flex items-center gap-3 rounded-xl border border-line bg-[#fbfcf8] p-3">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-mint text-[11px] text-forest">{icon}</span>
                      <span className="text-[11px] font-bold text-forest">{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="auth-note mt-4 text-center">
            DEMO ONLY · Not a medical device · MediTrail concept and pre-existing IP © Smartwaka Creative Nest.
          </div>
        </section>
      </div>

      {toast ? (
        <button
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-forest px-4 py-3 text-left text-xs font-extrabold text-white shadow-card"
          onClick={closeToast}
        >
          {toast}
        </button>
      ) : null}
    </main>
  );
}
