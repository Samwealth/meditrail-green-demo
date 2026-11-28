import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import type { Role } from "../types";
import { getDb } from "./db";
import { HttpError } from "./http";

export const SESSION_COOKIE = "meditrail_session";
export const SESSION_MAX_AGE = 60 * 60 * 12;

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: string;
  canSwitchRoles: boolean;
  providerId: string | null;
  providerName: string | null;
}

export interface Session {
  tokenHash: string;
  userId: string;
  role: Role;
  expiresAt: number;
  user: SessionUser;
}

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = await getDb();
  const tokenHash = hashSessionToken(token);
  const row = db
    .prepare(
      `SELECT s.token_hash, s.user_id, s.role, s.expires_at,
              u.id AS user_id_check, u.name, u.email, u.role AS user_role, u.status,
               u.can_switch_roles, u.provider_id, p.name AS provider_name
       FROM sessions s
       JOIN users u ON u.id = s.user_id
        LEFT JOIN providers p ON p.id = u.provider_id
       WHERE s.token_hash = ?`,
    )
    .get(tokenHash);

  if (!row) return null;

  const expiresAt = Number(row.expires_at);
  if (expiresAt <= Date.now() || String(row.status) !== "Active") {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
    return null;
  }

  return {
    tokenHash,
    userId: String(row.user_id),
    role: String(row.role) as Role,
    expiresAt,
    user: {
      id: String(row.user_id_check),
      name: String(row.name),
      email: String(row.email),
      role: String(row.user_role) as Role,
      status: String(row.status),
      canSwitchRoles: Number(row.can_switch_roles) === 1,
      providerId: row.provider_id ? String(row.provider_id) : null,
      providerName: row.provider_name ? String(row.provider_name) : null,
    },
  };
}

export function requireSession(session: Session | null): Session {
  if (!session) throw new HttpError(401, "Sign in to continue.");
  return session;
}

export function requestOrigin(request: Request): URL {
  const fallback = new URL(request.url);
  if (process.env.MEDITRAIL_TRUST_PROXY !== "1") return fallback;

  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (!forwardedHost) return fallback;

  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .replace(/:$/, "");
  const protocol = forwardedProto === "http" || forwardedProto === "https" ? forwardedProto : fallback.protocol.replace(":", "");

  return new URL(`${protocol}://${forwardedHost}`);
}

export function assertTrustedMutation(request: Request) {
  if (request.headers.get("x-meditrail-client") !== "1") {
    throw new HttpError(403, "Rejected: missing client request header.");
  }

  const contentType = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    throw new HttpError(415, "Mutations must use application/json.");
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) {
    throw new HttpError(403, "A same-origin request is required.");
  }
  let expected: URL;
  let received: URL;
  try {
    expected = requestOrigin(request);
    received = new URL(origin);
  } catch {
    throw new HttpError(403, "Invalid request origin.");
  }
  if (received.protocol !== expected.protocol || received.host !== expected.host) {
    throw new HttpError(403, "Cross-origin requests are not allowed.");
  }
}

export function clientIp(request: Request) {
  // Proxy headers are only trusted when the host explicitly runs behind a
  // reverse proxy; otherwise they are attacker-controlled.
  if (process.env.MEDITRAIL_TRUST_PROXY !== "1") return "local";
  const forwarded = request.headers.get("x-forwarded-for");
  return (forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local").slice(0, 100);
}
