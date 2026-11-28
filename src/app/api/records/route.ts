import { NextResponse } from "next/server";
import { assertTrustedMutation, clientIp, getSession, requireSession } from "../../../lib/server/auth";
import { errorResponse, HttpError } from "../../../lib/server/http";
import { dispatchAction, loadState } from "../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = requireSession(await getSession());
    const state = await loadState(session);
    const records = [...state.records].sort((a, b) => b.recordDate.localeCompare(a.recordDate));
    return NextResponse.json({ mode: "secure-local", records });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertTrustedMutation(request);
    const session = requireSession(await getSession());
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const origin = session.role === "patient" ? "patient" : session.role === "institution" ? "institution" : "provider";
    const result = await dispatchAction(session, "createRecord", { ...body, origin }, { ip: clientIp(request) });
    return NextResponse.json({ mode: "secure-local", record: result.record }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
