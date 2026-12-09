import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { publicEnv } from "@/lib/env/public";
import type { Database } from "@/types/database";

/**
 * Refreshes the Supabase session on every matched request and writes updated auth
 * cookies to the response. Called from src/proxy.ts.
 *
 * Signed-out visitors to signed-in areas are sent to the sign-in page here. This is an
 * optimistic check for a faster redirect only: pages check again on the server, and
 * authorization is always enforced by RLS in the database.
 */
const SIGNED_IN_AREAS = ["/account", "/admin", "/onboarding"];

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
  const { data } = await supabase.auth.getClaims();

  const path = request.nextUrl.pathname;
  if (!data?.claims && SIGNED_IN_AREAS.some((a) => path === a || path.startsWith(`${a}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  return response;
}
