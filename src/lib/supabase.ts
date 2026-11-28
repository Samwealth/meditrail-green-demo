import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Placeholder values keep this module import-safe in demo mode.
// They are never used by API routes unless Supabase credentials are configured.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://localhost:54321";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "demo-anon-key";

export const supabaseBrowser: SupabaseClient = createClient(url, anonKey);

export function supabaseForAccessToken(accessToken: string): SupabaseClient {
  return createClient(url, anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getAccessToken(request: Request): string | null {
  const header = request.headers.get("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}
