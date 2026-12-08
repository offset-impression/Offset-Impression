import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env/public";
import type { Database } from "@/types/database";

/**
 * Anonymous (no session, no cookies) server client for public data such as the catalogue.
 * It has only the `anon` role's rights, so RLS limits it to public rows.
 * Safe to use inside `use cache` functions because it does not read the request.
 */
export function createPublicClient() {
  return createSupabaseClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
