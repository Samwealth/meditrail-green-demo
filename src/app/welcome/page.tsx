import Link from "next/link";
import { BrandMark } from "../../components/ui";
import { WelcomeArt } from "../../components/welcome-art";

const demoAccounts = [
  { name: "Joel Miracle", email: "joelmiracle96@gmail.com", role: "Patient · all workspaces" },
  { name: "David Johnson", email: "david.demo@example.ng", role: "Patient" },
  { name: "Dr. Amara Okafor", email: "amara.demo@example.ng", role: "Provider" },
  { name: "HealthFirst Diagnostics", email: "ops.demo@healthfirst.ng", role: "Hospital / Lab" },
  { name: "MediTrail Admin", email: "admin.demo@meditrail.ng", role: "Admin" },
];

export default function WelcomePage() {
  return (
    <main className="auth-shell">
      <div className="auth-wrap">
        <section className="auth-story">
          <BrandMark tone="light" size="lg" />

          <div className="mt-10 max-w-xl">
            <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.16em] text-lime">
              Welcome to MediTrail
            </span>
            <h1 className="mt-5 text-3xl font-black leading-[1.12] tracking-tight sm:text-4xl">
              Your health story,
              <span className="block text-lime">in one secure place.</span>
            </h1>
            <p className="mt-4 max-w-md text-xs leading-relaxed text-white/75">
              Explore a lifetime health record with patient-controlled sharing, provider workflows, lab submissions and a full audit trail.
            </p>
          </div>

          <WelcomeArt className="mt-6" />

          <div className="mt-auto pt-4">
            <p className="text-[10px] leading-relaxed text-white/55">
              DEMO ONLY · No real patient records, clinical verification or live blockchain transactions. Concept and pre-existing IP © Smartwaka Creative Nest.
            </p>
          </div>
        </section>

        <section className="flex flex-col justify-center">
          <div className="auth-card">
            <div className="mb-6 flex items-center justify-between gap-3">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted">MediTrail / Welcome</span>
              <span className="status status-ok">Demo mode</span>
            </div>

            <h2 className="text-2xl font-black tracking-tight text-forest">See what we built</h2>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Open the live demo with a seeded account, or create your own demo account. Everything is fictional and clearly labelled.
            </p>

            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <Link className="btn" href="/login">
                Open the demo →
              </Link>
              <Link className="btn secondary" href="/register">
                Create an account
              </Link>
            </div>

            <div className="mt-7 border-t border-line pt-5">
              <div className="mb-3 text-[9px] font-extrabold uppercase tracking-[0.12em] text-muted">
                Demo logins · password demo1234
              </div>
              <div className="space-y-2">
                {demoAccounts.map((account) => (
                  <div key={account.email} className="flex items-start justify-between gap-3 rounded-xl border border-line bg-[#fbfcf8] px-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-extrabold text-forest">{account.name}</div>
                      <div className="truncate text-[10px] text-muted">{account.email}</div>
                    </div>
                    <span className="pill shrink-0">{account.role}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-muted">
                The primary login can preview all four workspaces. Other seeded accounts use the same password.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
