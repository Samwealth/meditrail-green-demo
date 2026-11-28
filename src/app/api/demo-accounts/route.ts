import { NextResponse } from "next/server";
import { errorResponse } from "../../../lib/server/http";
import { listDemoAccounts } from "../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ accounts: await listDemoAccounts() });
  } catch (error) {
    return errorResponse(error);
  }
}
