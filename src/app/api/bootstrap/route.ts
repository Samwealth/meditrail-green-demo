import { NextResponse } from "next/server";
import { getSession } from "../../../lib/server/auth";
import { errorResponse } from "../../../lib/server/http";
import { loadState } from "../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
    return NextResponse.json({
      mode: "secure-local",
      state: session ? await loadState(session) : null,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
