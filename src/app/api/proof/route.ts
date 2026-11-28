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
      "createProof",
      { recordId: typeof body.recordId === "string" ? body.recordId : null },
      { ip: clientIp(request) },
    );
    return NextResponse.json({
      mode: "secure-local",
      network: "Solana Devnet",
      simulated: true,
      reference: result.reference,
      message: "No transaction submitted — demo only. No medical content or personal identifier is stored on-chain.",
    });
  } catch (error) {
    return errorResponse(error);
  }
}
