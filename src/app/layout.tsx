import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import "./globals.css";
import { Footer, Header, HelpButton } from "@/components/storefront";
import { LanguageSwitcher } from "@/components/language-switcher";
import { getPublicSiteSettings } from "@/lib/site-settings";
import { auth } from "@/auth";
import { SpeedInsights } from "@vercel/speed-insights/next";

export const metadata: Metadata = {
  title: { default: "CrimsonTrendz | Wholesale Distribution", template: "%s | CrimsonTrendz" },
  description: "Wholesale product supply with clear communication, flexible order volumes and dependable fulfillment.",
  openGraph: { title: "CrimsonTrendz — Wholesale Distribution", description: "Wholesale supply, thoughtfully delivered.", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" dir="ltr" data-scroll-behavior="smooth"><body>
    <Suspense fallback={<div className="language-route-fallback" role="status" aria-label="Loading website"><span className="language-loader-spinner"/></div>}>
      <RequestAwareSite>{children}</RequestAwareSite>
    </Suspense>
    <SpeedInsights />
  </body></html>;
}

async function RequestAwareSite({children}:{children:React.ReactNode}) {
  const [settings,cookieStore,session]=await Promise.all([getPublicSiteSettings(),cookies(),auth()]);
  const storedLanguage=cookieStore.get("crimson-trade-language")?.value;
  const language=storedLanguage==="sw"||storedLanguage==="ar"?storedLanguage:"en";
  return <div className="site-locale-root" lang={language} dir={language==="ar"?"rtl":"ltr"} data-language-pending={language==="en"?undefined:"true"}>
    <div className="language-boot-screen" role="status" aria-label={language==="sw"?"Inapakia tovuti":language==="ar"?"جارٍ تحميل الموقع":"Loading website"}><span className="language-loader-spinner"/></div>
    <div className="site-locale-content"><Header companyName={settings.companyName} whatsappNumber={settings.whatsappNumber} signedInUser={session?.user.name || session?.user.email}/><main>{children}</main><Footer settings={settings} year={2026}/><LanguageSwitcher/><HelpButton number={settings.whatsappNumber} message={settings.whatsappMessage}/></div>
  </div>;
}
