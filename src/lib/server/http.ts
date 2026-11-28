import { NextResponse } from "next/server";

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export function errorResponse(error: unknown) {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  console.error("[meditrail] unexpected API error", error);
  return NextResponse.json({ error: "The request could not be completed." }, { status: 500 });
}

export function badRequest(message: string): never {
  throw new HttpError(400, message);
}

export function forbidden(message = "You do not have access to this action."): never {
  throw new HttpError(403, message);
}

export function unauthorized(message = "Sign in to continue."): never {
  throw new HttpError(401, message);
}
