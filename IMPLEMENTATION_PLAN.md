# MediTrail Implementation Plan — Phase 1

## 1. Purpose

This plan converts the PRD into a buildable first release. The goal is not to solve every healthcare interoperability problem at once. The goal is to prove the core patient journey end to end:

> A patient stores a record, grants time-limited access, a provider contributes a record, and both can check a tamper-evident integrity reference without putting medical content on-chain.

## 2. Guiding principles

- **Patient-centred:** the patient controls record visibility and sharing.
- **Off-chain by default:** medical documents and identifiable metadata never go on-chain.
- **Proof, not truth:** a hash match proves integrity relative to a stored reference, not clinical correctness.
- **Demo-safe:** simulated blockchain and verification results must be clearly labelled.
- **Production-aware:** authorisation and audit must live on the backend, not only in the UI.

## 3. Phase 1 scope

### In scope

- Patient sign-up, login, and health profile.
- Medical record upload metadata + private file reference.
- Medical record vault and timeline.
- Provider application and verification status.
- Provider record submission for authorised patients.
- Patient consent, expiry, and revocation.
- SHA-256 hash generation and comparison.
- Solana Devnet proof reference generation.
- Basic audit events for record, consent, and verification actions.

### Out of scope for Phase 1

- Real provider credential verification.
- Hospital / laboratory information system integrations.
- Cross-border interoperability.
- Real clinical decision support.
- Production identity verification.
- Real emergency access workflows.
- Advanced analytics.

## 4. Build sequence

### Step 1 — Foundation

- Next.js app with Tailwind styling adapted from the prototype.
- Supabase Auth for patient/provider/admin roles.
- `schema.sql` applied to Supabase.
- Environment variables configured.

### Step 2 — Patient vault

- Patient dashboard shell from the prototype.
- Upload form that sends metadata to `/api/records`.
- Private file upload to a non-public storage bucket.
- Hash generated client-side before upload and stored as `content_hash`.
- Record list, filter, timeline, and record detail views.

### Step 3 — Consent and sharing

- Share form with recipient, purpose, scope, and duration.
- `consent_permissions` table written through `/api/shares`.
- Access expiry and revoke actions.
- Provider views constrained by active consent.

### Step 4 — Provider contribution

- Provider dashboard.
- Access request queue.
- Add record form.
- Provider-submitted records marked `pending` until source/proof checks complete.
- Audit event written for every submission.

### Step 5 — Verification

- Client-side file hash helper in `src/lib/hash.ts`.
- `/api/verify` compares provided hash with stored `content_hash`.
- Result states: Verified, Verification failed, Pending, Unverified source.
- Clear disclaimer text in the UI.

### Step 6 — Solana Devnet proof

- Deploy `anchor/MediTrailProofs/lib.rs` to Devnet.
- Store proof PDA containing hash, proof ID, event type, authority, and timestamp.
- Save returned signature as `proof_reference` on the medical record.
- UI must display `Devnet / demo` until production posture is approved.

### Step 7 — Admin and audit

- Provider review queue.
- User list.
- Audit log viewer.
- Compliance/privacy page mirroring the prototype.

## 5. Acceptance criteria

A Phase 1 build is acceptable when:

1. A patient can register and log in.
2. A patient can add record metadata and a private file reference.
3. A record appears in the vault and timeline.
4. A patient can grant and revoke a time-limited permission.
5. A verified demo provider can see only authorised records.
6. A provider can submit a record for an authorised patient.
7. A file hash can be compared with the stored reference and return a clear status.
8. A Solana Devnet proof reference can be simulated or generated and shown in the UI.
9. No medical content or personal identifier is visible on-chain.
10. All verification screens display the integrity disclaimer.

## 6. Data flow summary

```text
Patient / Provider UI
        |
        | 1. hash file locally
        v
Next.js API routes
        |
        | 2. store metadata + private file path
        v
Supabase Postgres / Private Storage
        |
        | 3. create non-identifying proof
        v
Solana Devnet Anchor program
        |
        | 4. return transaction signature
        v
medical_records.proof_reference + access_audit
```

## 7. Later phases

- Phase 2: production authentication, encryption key management, backend consent enforcement, privacy testing.
- Phase 3: clinic/lab interoperability, standards-based record exchange, identity matching.
- Phase 4: wider network, cross-border evaluation, jurisdiction-specific compliance.
