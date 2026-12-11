import { Suspense } from "react";
import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StorefrontProvider } from "@/context/StorefrontContext";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AdminRouteHidden } from "@/components/layout/AdminRouteHidden";
import { WelcomeOfferPopup } from "@/components/layout/WelcomeOfferPopup";
import { fetchCmsFromApi } from "@/services/catalog.service";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Shree Shyam Collection | Heritage Indian Ethnic Wear",
  description:
    "Discover royal Banarasi silk sarees, bridal lehengas, Jaipur kurta sets, and handcrafted ethnic couture at Shree Shyam Collection.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

function safeHexColor(value: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : fallback;
}

async function LiveSiteHeader() {
  const cms = await fetchCmsFromApi();
  const primary = safeHexColor(cms.settings.primaryColor, "#641E32");
  const accent = safeHexColor(cms.settings.accentColor, "#D5AD72");
  const bg = safeHexColor(cms.settings.backgroundColor, "#FAF8F4");

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `:root{--brand-burgundy:${primary};--brand-champagne:${accent};--surface-ivory:${bg};}`,
        }}
      />
      <AdminRouteHidden>
        <SiteHeader initialCms={cms} />
      </AdminRouteHidden>
    </>
  );
}

async function LiveSiteFooter() {
  const cms = await fetchCmsFromApi();
  return (
    <AdminRouteHidden>
      <SiteFooter initialCms={cms} />
    </AdminRouteHidden>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-ivory text-ink font-sans">
        <StorefrontProvider>
          <Suspense fallback={<SiteHeader />}>
            <LiveSiteHeader />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Suspense fallback={<SiteFooter />}>
            <LiveSiteFooter />
          </Suspense>
          <Suspense fallback={null}>
            <AdminRouteHidden>
              <WelcomeOfferPopup />
            </AdminRouteHidden>
          </Suspense>
        </StorefrontProvider>
      </body>
    </html>
  );
}
