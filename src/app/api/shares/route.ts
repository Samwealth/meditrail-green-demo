import { NextResponse } from "next/server";
import { assertTrustedMutation, clientIp, getSession, requireSession } from "../../../lib/server/auth";
import { errorResponse } from "../../../lib/server/http";
import { dispatchAction, loadState } from "../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = requireSession(await getSession());
    const state = await loadState(session);
    return NextResponse.json({ mode: "secure-local", permissions: state.permissions });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertTrustedMutation(request);
    const session = requireSession(await getSession());
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const result = await dispatchAction(
      session,
      "createPermission",
      {
        granteeId: body.granteeId,
        purpose: body.purpose,
        scope: body.scope,
        recordIds: body.recordIds,
        days: body.durationDays ?? body.days ?? 7,
      },
      { ip: clientIp(request) },
    );
    return NextResponse.json({ mode: "secure-local", permission: result.permission }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertTrustedMutation(request);
    const session = requireSession(await getSession());
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const result = await dispatchAction(
      session,
      "revokePermission",
      { permissionId: body.permissionId },
      { ip: clientIp(request) },
    );
    return NextResponse.json({ mode: "secure-local", permission: result.permission });
  } catch (error) {
    return errorResponse(error);
  }
}
