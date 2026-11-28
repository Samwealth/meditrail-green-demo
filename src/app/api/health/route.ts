import { NextResponse } from "next/server";
import { modeLabel } from "../../../lib/runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    app: "MediTrail Implementation Starter",
    status: "ok",
    mode: "secure-local",
    backend: "sqlite",
    label: modeLabel,
    time: new Date().toISOString(),
  });
}
