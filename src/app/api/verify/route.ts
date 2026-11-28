import { NextResponse } from "next/server";
import { assertTrustedMutation, clientIp, getSession, requireSession } from "../../../lib/server/auth";
import { errorResponse } from "../../../lib/server/http";
import { dispatchAction } from "../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertTrustedMutation(request);
    const session = requireSession(await getSession());
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const result = await dispatchAction(
      session,
      "verifyRecord",
      { recordId: body.recordId, computedHash: body.computedHash },
      { ip: clientIp(request) },
    );
    return NextResponse.json({ mode: "secure-local", ...(result.result as Record<string, unknown>) });
  } catch (error) {
    return errorResponse(error);
  }
}
