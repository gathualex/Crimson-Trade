import { createClient } from "@/lib/supabase/server";
import { brandName, normalizeCompanyName } from "@/lib/brand";

export type PublicSiteSettings = {
  companyName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  whatsappMessage: string;
};

const defaults: PublicSiteSettings = {
  companyName: brandName,
  email: "sales@crimsontrade.com",
  phone: "",
  whatsappNumber: "254717779147",
  whatsappMessage: "Hello, I would like to enquire about wholesale supply.",
};

export async function getPublicSiteSettings(): Promise<PublicSiteSettings> {
  const supabase = await createClient();
  const { data: settings, error } = await supabase
    .from("WebsiteSettings")
    .select("companyName,email,phone,whatsappNumber,whatsappMessage")
    .eq("id", "default")
    .maybeSingle();

  if (error?.code === "PGRST205") {
    throw new Error(
      "Supabase cannot find public.WebsiteSettings. Apply supabase/setup.sql in the Supabase SQL Editor; if the table already exists, run supabase/refresh-website-settings.sql to reload the API schema cache.",
    );
  }
  if (error) throw new Error(`Could not load website settings: ${error.message}`);
  if (!settings) return defaults;

  return {
    companyName: normalizeCompanyName(settings.companyName),
    email: settings.email || defaults.email,
    phone: settings.phone || defaults.phone,
    whatsappNumber: settings.whatsappNumber || defaults.whatsappNumber,
    whatsappMessage: settings.whatsappMessage || defaults.whatsappMessage,
  };
}
