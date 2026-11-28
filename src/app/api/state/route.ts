import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  assertTrustedMutation,
  clientIp,
  getSession,
  type Session,
} from "../../../lib/server/auth";
import { errorResponse, HttpError } from "../../../lib/server/http";
import { dispatchAction, loadState } from "../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) throw new HttpError(401, "Sign in to continue.");
    return NextResponse.json({ mode: "secure-local", state: await loadState(session) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertTrustedMutation(request);
    const body = (await request.json().catch(() => ({}))) as {
      action?: string;
      payload?: Record<string, unknown>;
    };
    if (!body.action || typeof body.action !== "string") {
      throw new HttpError(400, "action is required");
    }

    const session = await getSession();
    const result = await dispatchAction(session, body.action, body.payload ?? {}, { ip: clientIp(request) });

    const cookieStore = await cookies();
    if (result.cookie) {
      cookieStore.set({
        name: result.cookie.name,
        value: result.cookie.value,
        maxAge: result.cookie.maxAge,
        httpOnly: true,
        sameSite: "strict",
        // Local hosting is served over HTTP. Set MEDITRAIL_SECURE_COOKIES=1
        // only when the demo is deployed behind HTTPS.
        secure: process.env.MEDITRAIL_SECURE_COOKIES === "1",
        path: "/",
      });
    }
    if (result.clearCookie) cookieStore.delete(SESSION_COOKIE);

    const { cookie, clearCookie, _session, ...publicResult } = result;
    let active: Session | null = session;
    if (result.clearCookie) active = null;
    else if (_session) active = _session;

    return NextResponse.json({
      mode: "secure-local",
      ...publicResult,
      state: active ? await loadState(active) : null,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
