# MediTrail — Interactive Demo Application

MediTrail is a health-technology concept and interactive demo for a universal lifetime health record platform:

> **Your Health. Your History. Everywhere.**

This implementation turns the visual prototype and PRD into a working four-role Next.js application using durable local SQLite demo data, server-enforced sessions and authorization, client-side SHA-256 fingerprints, consent rules, simulated Solana Devnet proof references, and access/consent audit history.

It is **not** a production healthcare system. Clinical content, identity verification, encryption key management, consent enforcement, and regulatory compliance require a separate security and privacy review before real patient data is used.

The visual prototype remains in `../MediTrail_Prototype.html`.

---

## Live demo

**[Open the live demo](https://meditrail-green-demo.onrender.com)**

Or start from the **[welcome page](https://meditrail-green-demo.onrender.com/welcome)**, which includes the illustration, navigation shortcuts and the full demo login list.

The deployed demo is hosted on Render's free plan. The free instance spins down after inactivity, so the first request may take about 50 seconds to wake up. Demo data is seeded on startup and resets when the instance restarts. This remains a demo only: no real patient records, live blockchain transactions, or clinical verification.

### Demo logins

All seeded accounts use password `demo1234`.

| Email | Role |
| --- | --- |
| `joelmiracle96@gmail.com` | Patient · can preview all four workspaces |
| `david.demo@example.ng` | Patient |
| `amara.demo@example.ng` | Provider |
| `ops.demo@healthfirst.ng` | Hospital / Lab |
| `admin.demo@meditrail.ng` | Admin |

---

## Included roles and workflows

### Patient workspace

- Dashboard
- Medical records vault
- Health timeline
- Record sharing and revocation
- Healthcare provider directory
- Integrity verification
- Access and activity history
- Health profile editing
- Upload record
- Request provider access
- Apply as a provider
- Record detail modal

### Provider workspace

- Dashboard
- Access request approval/decline workflow
- Patient view
- Submit clinical record
- Integrity verification
- Simulated Solana Devnet proof
- Activity log

### Hospital / laboratory workspace

- Dashboard
- Staff invitation
- Record submission and review
- Verified submissions are added to the patient vault
- Integrity verification
- Simulated Solana Devnet proof
- Activity log

### Admin workspace

- Dashboard
- User suspension/reactivation
- Provider verification and suspension
- Audit logs
- Privacy and data policy
- Activity history

---

## What is included

```text
MediTrail_Implementation_Starter/
├── README.md
├── IMPLEMENTATION_PLAN.md
├── DECISIONS_FOR_REVIEW.md
├── RUN_LOCAL.ps1
├── RUN_LOCAL.cmd
├── SMOKE_TEST.ps1
├── package.json
├── .env.example
├── schema.sql
├── data/                         # created at runtime, gitignored
│   └── meditrail.db
├── src/
│   ├── components/
│   │   ├── app-context.tsx
│   │   ├── app-shell.tsx
│   │   ├── auth-screen.tsx
│   │   ├── modals.tsx
│   │   ├── ui.tsx
│   │   └── pages/
│   │       ├── patient.tsx
│   │       ├── provider.tsx
│   │       ├── institution.tsx
│   │       ├── admin.tsx
│   │       └── shared.tsx
│   ├── lib/
│   │   ├── server/
│   │   │   ├── auth.ts
│   │   │   ├── db.ts
│   │   │   ├── http.ts
│   │   │   ├── password.ts
│   │   │   ├── store.ts
│   │   │   └── validation.ts
│   │   ├── format.ts
│   │   ├── hash.ts
│   │   ├── runtime.ts
│   │   ├── supabase.ts
│   │   └── types.ts
│   └── app/
│       ├── page.tsx
│       ├── layout.tsx
│       ├── globals.css
│       └── api/
│           ├── audit/route.ts
│           ├── demo-accounts/route.ts
│           ├── health/route.ts
│           ├── proof/route.ts
│           ├── records/route.ts
│           ├── shares/route.ts
│           ├── state/route.ts
│           └── verify/route.ts
└── anchor/
    └── MediTrailProofs/
        └── lib.rs
```

---

## Stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 16 App Router + React 19 + TypeScript |
| UI | Tailwind CSS |
| Demo state | Server-side action dispatcher with per-role state filtering |
| Backend | Next.js Route Handlers on Node.js |
| Database / Auth | Local SQLite via `node:sqlite`, scrypt password hashes, hashed session tokens |
| Production target | Supabase PostgreSQL + Supabase Auth (not required for this local build) |
| File storage | Private encrypted object storage intended for production |
| Blockchain | Solana Devnet proof references, simulated only |
| On-chain program | Anchor / Rust skeleton |

---

## Run the demo from GitHub with Codespaces

From the GitHub repository, click **Code → Codespaces → Create codespace on main**. The included dev container uses Node.js 22 and runs `npm install` automatically.

In the Codespace terminal, start the app:

```bash
npm run dev
```

GitHub forwards port `3000`. Click the forwarded port notification or open the **Ports** tab and open port `3000`, then go to `/login`.

Primary demo login:

```text
joelmiracle96@gmail.com / demo1234
```

This is the easiest way to show the working demo from GitHub without installing Node.js on another computer. A GitHub account is required to create a Codespace.

---

## Run it locally

The app runs in **secure local demo mode** without Supabase credentials. Demo data is persisted in `data/meditrail.db` and survives restarts. Delete that file to reset the demo to its seeded state.

If Node.js is on your PATH:

```bash
npm install
npm run dev
```

On this machine, use either launcher:

```powershell
.\RUN_LOCAL.ps1
```

or double-click / run:

```text
RUN_LOCAL.cmd
```

To host the production build as a detached local website that keeps running independently, use:

```powershell
.\HOST_LOCAL.ps1
```

or double-click / run:

```text
HOST_LOCAL.cmd
```

This stops any existing server on port `3000`, starts `next start` in the background, writes logs to `host-local.log` and `host-local.err.log`, and opens the site automatically.

Then open:

```text
http://localhost:3000
```

Health check:

```text
http://localhost:3000/api/health
```

The app opens on the dedicated **login page**:

```text
http://localhost:3000/login
http://localhost:3000/register
```

Visiting the root URL while signed out redirects to `/login`. You can create a patient, provider or hospital/lab account on the registration page, or use one-click sign-in for the seeded demo accounts on the login page. The primary seeded login is `joelmiracle96@gmail.com` with password `demo1234`; it can preview all four workspaces. Other seeded accounts also use `demo1234`. New passwords must be 8–128 characters. Passwords are verified on the server and stored only as salted scrypt hashes.

Use the **↪ Sign out** button in the top bar (or at the bottom of the sidebar) to log out. You will return to `/login`, where you can sign in again with any demo account.

The visual system now follows the original `MediTrail_Prototype.html` style: fixed 250px sidebar, green/forest palette, compact cards, pill badges, devnet chip, hero panel and patient dashboard panels. Colors: ink `#18251d`, forest `#1d3b2d`, green `#1b8d4d`, lime `#a4d92f` and mint `#e5f5e9`.

One-command security and API smoke test while the server is running:

```powershell
.\SMOKE_TEST.ps1
```

In addition to the happy-path login, records, verification and proof checks, the script verifies that these bypass attempts are rejected server-side:

- unauthenticated `/api/state` returns `401`
- missing `x-meditrail-client: 1` header returns `403`
- cross-origin mutation returns `403`
- self-registered `switchRole` escalation returns `403`
- non-admin `updateUser` returns `403`
- provider name spoofing cannot inherit a verified provider identity
- a copied provider name sees no patient records
- institution submission without active patient consent returns `403`

Useful commands:

```bash
npm run typecheck
npm run build
npm start
npm audit --omit=dev
```

Optional local backend settings in `.env.local`:

```text
MEDITRAIL_DB_PATH=./data/meditrail.db
MEDITRAIL_SECURE_COOKIES=0
```

Set `MEDITRAIL_SECURE_COOKIES=1` only when serving the demo over HTTPS. The default local HTTP host leaves it disabled so sign-in works on `localhost` and the LAN address.

---

## State and API model

The full UI uses:

```text
GET  /api/state
POST /api/state  { action, payload }
```

- `GET /api/state` requires the httpOnly `meditrail_session` cookie and returns a state filtered to that session's role, ownership and consent.
- Every mutation requires `x-meditrail-client: 1`, exactly `Content-Type: application/json`, and a same-origin `Origin` header with matching scheme, host and port. Cross-origin mutations are rejected.
- Session tokens are random, stored only as SHA-256 hashes, and expire after 12 hours. Plaintext passwords are never stored. Suspended users and suspended providers have their sessions revoked.
- Failed sign-ins are locked per email/IP and per email after five attempts for 15 minutes; errors are generic. Proxy headers are ignored unless `MEDITRAIL_TRUST_PROXY=1`.

Supported actions include:

- `registerUser`
- `loginUser`
- `logoutUser`
- `switchRole`
- `updateProfile`
- `createRecord`
- `createPermission`
- `revokePermission`
- `verifyRecord`
- `createProof`
- `createRequest`
- `respondRequest`
- `createSubmission`
- `reviewSubmission`
- `createProviderApplication`
- `reviewProvider`
- `inviteStaff`
- `updateUser`

The earlier endpoint group remains available for compatibility and uses the same session and CSRF rules:

- `/api/records`
- `/api/shares`
- `/api/verify`
- `/api/proof`
- `/api/audit`
- `/api/bootstrap`
- `/api/demo-accounts`
- `/api/health`

Role and ownership enforcement happens in `src/lib/server/store.ts`, not in the browser. Authorization always uses the account role, so the seeded workspace switcher only changes the UI preview and never grants provider, institution or admin powers.

Provider and institution identity is bound to a linked provider ID, not a display name. Actions require a linked, verified provider profile; copying a provider's name does not grant access. Consent is filtered per record and scope, not per patient: a laboratory permission exposes only laboratory records. Consent is rechecked when a pending submission is promoted. Staff lists are scoped to the institution. Only seeded demo accounts can switch workspaces; self-registered accounts cannot escalate roles. Approved provider applications bind the applicant account to the verified provider profile.

---

## Optional Supabase connection

1. Create a Supabase project.
2. Run `schema.sql` in the Supabase SQL editor.
3. Copy `.env.example` to `.env.local` and fill in the values for a future production deployment.
4. Configure Supabase Auth, database RLS and private object storage before using real patient data.

This local build does **not** use Supabase credentials. The future production path remains Supabase PostgreSQL + Supabase Auth.

### Anchor program

Build and deploy the Solana program separately:

```bash
anchor build
anchor test
anchor deploy --provider.cluster devnet
```

Replace the placeholder program ID in `anchor/MediTrailProofs/lib.rs`, `anchor/Anchor.toml`, and `.env.local` with your deployed Devnet program ID. Live transaction signing is intentionally disabled.

---

## Important implementation boundaries

- All records and activity are clearly labelled as **demo/test data**.
- Medical files stay **off-chain** in private encrypted storage.
- The database stores metadata, private storage paths, consent rules, and audit references.
- The blockchain stores only non-identifying proof references: hash, event type, timestamp, authority, and proof ID.
- No patient name, diagnosis, prescription, phone number, or medical document content is written on-chain.
- Hash verification proves document integrity only. It does **not** prove clinical accuracy.
- Solana Devnet proof actions are simulated and submit **no real transaction**.
- The local demo enforces authorisation, role checks, consent and audit logging server-side; production still requires real provider credential verification and immutable audit storage.

---

## Validation completed

- `npm run typecheck` — passes
- `npm run build` — passes on Next.js 16.4.6
- `npm audit --omit=dev` — 0 production vulnerabilities
- `SMOKE_TEST.ps1` — happy path plus thirteen server-side bypass checks pass
- `/api/health` — passes on `localhost:3000` and the LAN address
- Browser sign-out → sign-in loop — passes with the secure session cookie
- Browser console — no errors on the signed-out login page or after sign-in
- Earlier browser workflow validation — all patient, provider, institution and admin pages rendered and core workflows passed
- Verified workflows:
  - patient upload
  - consent grant and revoke
  - provider access request
  - profile update
  - record details modal
  - hash verification
  - simulated Devnet proof
  - provider request approval
  - provider record submission
  - staff invitation
  - institution submission and vault promotion
  - provider verification
  - user suspension
  - audit and policy pages
  - demo registration
  - demo sign-in and one-click account switching
  - sign-out and return to sign-in page

---

## Review focus

Please review these before using real patient data:

1. Is Next.js + Supabase acceptable for the first implementation, or should we use a separate API service?
2. Should encryption keys be platform-managed, patient-managed, or hybrid?
3. Which Nigerian identity/provider verification source should be used for real onboarding?
4. Should on-chain proof anchoring happen for every upload, or be batched?
5. What retention and revocation rules should apply to audit records?
6. Should the first live app remain patient-only until provider verification is production-ready?

See `DECISIONS_FOR_REVIEW.md` for the full list.

---

MediTrail concept and pre-existing IP © Smartwaka Creative Nest.
