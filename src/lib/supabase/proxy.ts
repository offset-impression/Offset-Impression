import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { publicEnv } from "@/lib/env/public";
import type { Database } from "@/types/database";

/**
 * Refreshes the Supabase session on every matched request and writes updated auth
 * cookies to the response. Called from src/proxy.ts.
 *
 * Route protection (redirecting signed-out users) is added in Milestone 2; it will be
 * an optimistic check only. Authorization is always enforced by RLS in the database.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          // Responses that set auth cookies must never be cached by a CDN.
          Object.entries(headers ?? {}).forEach(([key, value]) =>
            response.headers.set(key, String(value)),
          );
        },
      },
    },
  );

  // Do not add code between creating the client and this call: getClaims() validates
  // the JWT and triggers a token refresh when needed.
  await supabase.auth.getClaims();

  return response;
}
