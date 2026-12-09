import { createClient } from "@supabase/supabase-js";

/**
 * Cookie-free client for public website content (catalogue, company profile).
 * Uses the public key, so only rows that visitors may see are returned.
 * Safe to use inside "use cache" functions. Returns null when not configured.
 */
export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
