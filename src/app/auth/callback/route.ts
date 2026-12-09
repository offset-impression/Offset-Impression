import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { safeNext } from "@/lib/action";
import { createClient } from "@/lib/supabase/server";

/**
 * Landing point for links in Supabase emails (confirm sign-up, reset password, change email).
 * Supports both link styles: token_hash (custom templates) and code (PKCE default).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  const supabase = await createClient();
  let ok = false;
  if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  } else if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  }
  if (ok) return NextResponse.redirect(new URL(next, origin));
  // A sign-up link opened in another browser: Supabase has already confirmed the email,
  // but this browser cannot finish the sign-in. Ask the person to sign in.
  if (code && next !== "/reset-password") {
    return NextResponse.redirect(
      new URL(`/sign-in?confirmed=1&next=${encodeURIComponent(next)}`, origin),
    );
  }
  return NextResponse.redirect(new URL("/sign-in?link=expired", origin));
}
