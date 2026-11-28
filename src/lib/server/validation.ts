import { HttpError } from "./http";

export const RECORD_CATEGORIES = ["Laboratory", "Consultation", "Prescription", "Imaging", "Other"] as const;
export const PERMISSION_SCOPES = ["Selected records", "All records", "Laboratory records", "Consultation records"] as const;

export function text(value: unknown, label: string, min = 1, max = 200): string {
  if (typeof value !== "string") throw new HttpError(400, `${label} must be text.`);
  const clean = value.trim();
  if (clean.length < min || clean.length > max) {
    throw new HttpError(400, `${label} must be between ${min} and ${max} characters.`);
  }
  return clean;
}

export function optionalText(value: unknown, label: string, max = 200): string {
  if (value === undefined || value === null || value === "") return "";
  return text(value, label, 1, max);
}

export function emailAddress(value: unknown): string {
  const clean = text(value, "Email", 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
    throw new HttpError(400, "Enter a valid email address.");
  }
  return clean;
}

export function password(value: unknown): string {
  if (typeof value !== "string" || value.length < 8 || value.length > 128) {
    throw new HttpError(400, "Password must be between 8 and 128 characters.");
  }
  return value;
}

export function sha256Hash(value: unknown, label = "Fingerprint"): string {
  const clean = text(value, label, 64, 64);
  if (!/^[a-f0-9]{64}$/i.test(clean)) {
    throw new HttpError(400, `${label} must be a 64-character SHA-256 hex value.`);
  }
  return clean.toLowerCase();
}

export function isoDate(value: unknown): string {
  const clean = text(value, "Date", 10, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) throw new HttpError(400, "Date must use YYYY-MM-DD.");
  const parsed = new Date(`${clean}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== clean) {
    throw new HttpError(400, "Date is not valid.");
  }
  return clean;
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  const clean = text(value, label);
  if (!allowed.includes(clean as T)) {
    throw new HttpError(400, `${label} must be one of: ${allowed.join(", ")}.`);
  }
  return clean as T;
}

export function integer(value: unknown, label: string, min: number, max: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new HttpError(400, `${label} must be a whole number between ${min} and ${max}.`);
  }
  return parsed;
}

export function stringArray(value: unknown, label: string, max = 100): string[] {
  if (!Array.isArray(value)) throw new HttpError(400, `${label} must be a list.`);
  if (value.length > max) throw new HttpError(400, `${label} contains too many items.`);
  return value.map((item, index) => text(item, `${label} ${index + 1}`, 1, 120));
}

export function safeStoragePath(value: unknown): string {
  const clean = text(value, "Storage path", 1, 300);
  if (clean.includes("\\") || clean.includes("..") || clean.startsWith("/")) {
    throw new HttpError(400, "Storage path is not valid.");
  }
  return clean;
}
