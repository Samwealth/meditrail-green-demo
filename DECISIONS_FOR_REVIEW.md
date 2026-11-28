# Decisions for Review

These are the choices that should be confirmed before real implementation begins.

## 1. Backend shape

**Current starter choice:** Next.js API routes + Supabase.

**Alternative:** separate NestJS/Express API with PostgreSQL.

**Why it matters:** a separate API is easier to harden and scale independently; Next.js API routes are faster for a hackathon prototype.

**Decision needed:** keep Next.js API routes for Phase 1, or start with a standalone backend?

---

## 2. Encryption model

**Options:**

- Platform-managed keys: simpler UX, requires high trust in the platform.
- Patient-held keys: stronger patient control, harder recovery and sharing UX.
- Hybrid: platform keys for Phase 1, patient-controlled key escrow design later.

**Current starter assumption:** hybrid / platform-managed for Phase 1, clearly documented as not final.

**Decision needed:** acceptable for demo, or should we design patient-held keys from day one?

---

## 3. Provider verification source

**Decision needed:** what proves a Nigerian doctor, clinic, or laboratory is legitimate?

Possible inputs:

- medical council registration
- institutional licence
- facility registration
- manual admin review
- third-party identity provider

The prototype labels providers as "Verified demo" only.

---

## 4. On-chain proof frequency

**Options:**

- one Devnet transaction per record
- batched Merkle root for many records
- anchor only consent/audit events, not every record

**Current starter choice:** one proof reference per record for clarity.

**Decision needed:** is per-record anchoring acceptable for the hackathon?

---

## 5. Audit retention

**Decision needed:** how long should access and consent events be retained, and can they be revoked or redacted?

Public blockchain references are persistent, so only non-identifying event references should be anchored.

---

## 6. Live data policy

**Recommendation:** Phase 1 should use fictional/test data only.

**Decision needed:** do we allow limited real patient data in a pilot, and if so under what consent and legal review?

---

## 7. Interoperability standard

**Decision needed:** should Phase 2/3 target FHIR, a custom schema, or both?

The current starter uses a simple internal record model (`category`, `title`, `date`, `source`) so the demo remains understandable.

---

## 8. Ownership and IP

The MediTrail concept, branding, documentation, strategy, and pre-existing IP remain with Smartwaka Creative Nest. Separate contribution or ownership arrangements must be agreed in writing.
