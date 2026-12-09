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
  businessHours: string | null;
};

const EMPTY: CompanyProfile = {
  businessName: CONFIRMED.businessName,
  address: null,
  city: CONFIRMED.city,
  countryCode: CONFIRMED.countryCode,
  phone: null,
  whatsapp: null,
  email: null,
  businessHours: null,
};

/** Public contact details from the site_settings table. Missing values stay null. */
export async function getCompanyProfile(): Promise<CompanyProfile> {
  "use cache";
  cacheTag("site-settings");
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("site_settings")
    .select("phone, whatsapp, email, address, business_hours")
    .maybeSingle();
  if (error) console.error("Site settings query failed", error);
  if (!data) return EMPTY;
  return {
    ...EMPTY,
    address: data.address || null,
    phone: data.phone || null,
    whatsapp: data.whatsapp || null,
    email: data.email || null,
    businessHours: data.business_hours || null,
  };
}

export { whatsappLink } from "./whatsapp-link";
