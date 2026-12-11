import React, { Suspense } from "react";
import type { Metadata } from "next";
import { fetchCmsFromApi } from "@/services/catalog.service";
import { DEFAULT_CMS } from "@/data/defaultCms";
import { ContactUsClient } from "@/components/contact/ContactUsClient";

export const metadata: Metadata = {
  title: "Contact Us | Shree Shyam Collection",
  description:
    "Reach Shree Shyam Collection boutique concierge via phone (+91 7678227838) or email (shreeshyamcollection576@gmail.com) for bridal styling, orders, and support.",
};

async function ContactUsLoader() {
  const cms = await fetchCmsFromApi().catch(() => DEFAULT_CMS);
  return <ContactUsClient initialSettings={cms.settings} />;
}

export default function ContactPage() {
  return (
    <Suspense fallback={<ContactUsClient initialSettings={DEFAULT_CMS.settings} />}>
      <ContactUsLoader />
    </Suspense>
  );
}
