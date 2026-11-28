"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
};

export function Button({ variant = "primary", className = "", children, ...props }: ButtonProps) {
  const variantClass =
    variant === "secondary" ? "btn secondary" : variant === "danger" ? "btn danger" : variant === "ghost" ? "textlink" : "btn";
  return (
    <button className={`${variantClass} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function BrandMark({
  tone = "solid",
  size = "md",
  showText = true,
}: {
  tone?: "solid" | "light";
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}) {
  const box = size === "lg" ? "h-14 w-14 text-2xl" : size === "sm" ? "h-9 w-9 text-lg" : "h-10 w-10 text-xl";
  const light = tone === "light";

  return (
    <div className={`brand ${light ? "brand-light" : ""}`} style={{ padding: 0 }}>
      <div className={`logo ${box}`} style={light ? { background: "rgba(255,255,255,.12)", color: "#a4d92f" } : undefined}>
        M
      </div>
      {showText ? (
        <div>
          <strong>MediTrail</strong>
          <small>YOUR HEALTH. YOUR HISTORY. EVERYWHERE.</small>
        </div>
      ) : null}
    </div>
  );
}

export function Card({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {title || action || subtitle ? (
        <div className="section-title">
          <div>
            {title ? <h3>{title}</h3> : null}
            {subtitle ? <p style={{ margin: "6px 0 0", color: "var(--muted)", fontSize: 11, lineHeight: 1.6 }}>{subtitle}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Status({ value }: { value: string }) {
  const normalized = value.toLowerCase();
  let className = "status neutral";
  if (["verified", "active", "approved", "ok", "authorised", "authorized"].includes(normalized)) className = "status";
  else if (["failed", "revoked", "declined", "rejected", "suspended", "flagged"].includes(normalized)) className = "status fail";
  else if (["pending", "pending verification", "invited", "review"].includes(normalized)) className = "status pending";
  else if (normalized.includes("devnet") || normalized.includes("demo")) className = "status info";
  else className = "status warn";
  return <span className={className}>{value}</span>;
}

export function Pill({ children }: { children: ReactNode }) {
  return <span className="pill">{children}</span>;
}

export function Stat({ label, value, note, tone = "forest" }: { label: string; value: string | number; note: string; tone?: "forest" | "green" }) {
  return (
    <div className="stat">
      <small>{label}</small>
      <b style={tone === "green" ? { color: "var(--green)" } : undefined}>{value}</b>
      <span className="trend">{note}</span>
    </div>
  );
}

export function Hash({ children }: { children: ReactNode }) {
  return <div className="hash">{children}</div>;
}

export function Modal({
  title,
  description,
  children,
  onClose,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="modal" role="dialog" aria-modal="true">
      <div className="modalbox">
        <div className="modalhead">
          <div>
            <h3>{title}</h3>
            {description ? <p style={{ margin: "6px 0 0", color: "var(--muted)", fontSize: 11, lineHeight: 1.6 }}>{description}</p> : null}
          </div>
          <button className="close" onClick={onClose} aria-label="Close dialog" type="button">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}
