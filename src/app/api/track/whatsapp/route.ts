import { createAdminClient } from "@/lib/supabase/admin";
import { getCompanyProfile } from "@/lib/site/company";
import { whatsappLink } from "@/lib/site/whatsapp-link";

const BOT = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|headless|lighthouse/i;

/** Records one tap on a WhatsApp button of the public website (see WhatsAppClickTracker). */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  if (BOT.test(request.headers.get("user-agent") ?? "")) return done;
  const raw = await request.text();
  if (raw.length > 1000) return done;

  let page: unknown;
  let to: unknown;
  try {
    ({ page, to } = JSON.parse(raw) as { page?: unknown; to?: unknown });
  } catch {
    return done;
  }
  if (typeof page !== "string" || typeof to !== "string") return done;
  if (!/^\/[\w\-./]{0,299}$/.test(page) || page.startsWith("/admin")) return done;

  const ours = whatsappLink((await getCompanyProfile()).whatsapp);
  if (!ours || ours !== `https://wa.me/${to}`) return done;

  const country = request.headers.get("x-vercel-ip-country");
  try {
    const { error } = await createAdminClient()
      .from("whatsapp_clicks")
      .insert({ page, country: country && /^[A-Z]{2}$/.test(country) ? country : null });
    if (error) console.error("whatsapp click not recorded", error.message);
  } catch (e) {
    console.error("whatsapp click not recorded", e instanceof Error ? e.message : e);
  }
  return done;
}
