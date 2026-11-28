import { NextResponse } from "next/server";
import { getSession, requireSession } from "../../../lib/server/auth";
import { errorResponse } from "../../../lib/server/http";
import { loadState } from "../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = requireSession(await getSession());
    const state = await loadState(session);
    return NextResponse.json({ mode: "secure-local", events: state.audit.slice(0, 100) });
  } catch (error) {
    return errorResponse(error);
  }
}
