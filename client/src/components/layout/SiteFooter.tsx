"use client";

import Link from "next/link";
import {
  Headphones,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useStorefront } from "@/context/StorefrontContext";
import { BrandLogo } from "@/components/ui/BrandLogo";
import type { PublicCmsPayload } from "@/types/cms";

export function SiteFooter({ initialCms }: { initialCms?: PublicCmsPayload }) {
  const { cms: contextCms } = useStorefront();
  const cms = initialCms ?? contextCms;
  const { settings, footerColumns } = cms;

  const freeShippingRupees = Math.max(
    0,
    Math.round((settings.freeShippingPaise || 99900) / 100)
  );

  const trustItems = [
    {
      icon: Truck,
      title: "Free Insured Shipping",
      subtitle:
        freeShippingRupees > 0
          ? `Complimentary delivery on orders ₹${freeShippingRupees.toLocaleString("en-IN")}+`
          : "Complimentary delivery across India",
    },
    {
      icon: RotateCcw,
      title: "7-Day Easy Returns",
      subtitle: "Hassle-free exchanges & pickup",
    },
    {
      icon: ShieldCheck,
      title: "100% Secure Payments",
      subtitle: settings.codEnabled
        ? "Razorpay UPI, Cards & COD"
        : "Razorpay UPI, Cards & Netbanking",
    },
    {
      icon: Headphones,
      title: "Boutique Concierge",
      subtitle: "Styling support Mon–Sat, 10 AM – 7 PM",
    },
  ];

  const paymentBadges = settings.codEnabled
    ? ["UPI", "VISA", "MASTERCARD", "RUPAY", "COD"]
    : ["UPI", "VISA", "MASTERCARD", "RUPAY"];

  return (
    <footer id="footer" className="bg-espresso text-ivory/90">
      {/* Integrated Trust Strip */}
      <div className="bg-white border-b border-hairline text-espresso">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {trustItems.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-ivory border border-champagne/50 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-burgundy" />
                </div>
                <div>
                  <h3 className="font-serif text-sm font-semibold text-espresso">
                    {item.title}
                  </h3>
                  <p className="text-xs text-muted mt-0.5">{item.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Dark Espresso Footer */}
      <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo
              variant="light"
              brandName={settings.brandName}
              brandSubname={settings.brandSubname}
            />
            <p className="text-sm text-ivory/75 leading-relaxed max-w-sm">
              {settings.footerBio}
            </p>
            <div className="space-y-2 text-xs text-ivory/70 pt-1">
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-champagne shrink-0" />
                <a
                  href={`tel:${settings.supportPhone.replace(/[^+\d]/g, "")}`}
                  className="hover:text-champagne transition-colors"
                >
                  {settings.supportPhone}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-champagne shrink-0" />
                <a
                  href={`mailto:${settings.supportEmail}`}
                  className="hover:text-champagne transition-colors break-all"
                >
                  {settings.supportEmail}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-champagne shrink-0" />
                <span>{settings.storeAddress}</span>
              </p>
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {footerColumns.map((col) => (
              <div key={col.id}>
                <h3 className="font-serif text-sm font-semibold tracking-wider uppercase text-champagne mb-4">
                  {col.heading}
                </h3>
                <ul className="space-y-2.5">
                  {col.links.map((link) => (
                    <li key={`${col.id}-${link.label}`}>
                      <Link
                        href={link.href}
                        className="text-xs sm:text-sm text-ivory/75 hover:text-champagne transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ivory/60">
          <p>{settings.copyrightText}</p>
          <div className="flex items-center gap-2">
            {paymentBadges.map((badge) => (
              <span
                key={badge}
                className="px-2.5 py-1 rounded bg-white/10 border border-white/10 text-[10px] font-semibold tracking-wider text-ivory/85"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
