import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { CONFIRMED } from "./facts";

export type CompanyProfile = {
  businessName: string;
  address: string | null;
  city: string;
  countryCode: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
};

const FALLBACK: CompanyProfile = {
  businessName: CONFIRMED.businessName,
  address: null,
  city: CONFIRMED.city,
  countryCode: CONFIRMED.countryCode,
  phone: null,
  whatsapp: null,
  email: null,
};

/** Public contact details (from Settings in the dashboard). Missing values stay null. */
export async function getCompanyProfile(): Promise<CompanyProfile> {
  "use cache";
  cacheTag("company");
  cacheLife("hours");

  const supabase = createPublicClient();
  if (!supabase) return FALLBACK;
  const { data } = await supabase.from("public_company_profile").select("*").maybeSingle();
  if (!data) return FALLBACK;
  return {
    businessName: data.business_name || FALLBACK.businessName,
    address: data.address || null,
    city: data.city || FALLBACK.city,
    countryCode: data.country_code || FALLBACK.countryCode,
    phone: data.phone || null,
    whatsapp: data.whatsapp || null,
    email: data.email || null,
  };
}

export { whatsappLink } from "./whatsapp-link";
