"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AtSign,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { useStorefront } from "@/context/StorefrontContext";
import type { CmsSiteSettings } from "@/types/cms";

interface ContactUsClientProps {
  initialSettings: CmsSiteSettings;
}

export function ContactUsClient({ initialSettings }: ContactUsClientProps) {
  const { cms } = useStorefront();
  const settings = cms.settings.supportEmail ? cms.settings : initialSettings;

  const cleanPhoneHref = settings.supportPhone.replace(/[^+\d]/g, "");
  const whatsappDigits = settings.supportPhone.replace(/\D/g, "");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState("Order & Shipping Help");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(
      `[Shree Shyam Collection] ${topic} — ${name || "Customer Inquiry"}`
    );
    const body = encodeURIComponent(
      `Name: ${name}\nPhone: ${phone}\nTopic: ${topic}\n\nMessage:\n${message}`
    );
    window.location.href = `mailto:${settings.supportEmail}?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <main className="min-h-screen bg-[#FAF8F4] text-espresso">
      {/* Header Banner */}
      <section className="bg-espresso text-ivory border-b border-champagne/20">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-champagne font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Concierge &amp; Boutique Care
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-ivory">
            Contact Us
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-ivory/75 leading-relaxed">
            Whether you need bridal lehenga styling, Banarasi drape advice, custom blouse sizing, or order assistance, our Faridabad boutique team is ready to help.
          </p>
        </div>
      </section>

      {/* Contact Cards + Inquiry Form */}
      <section className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Left: Direct Channels */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl border border-sand p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-taupe">
                    Phone &amp; WhatsApp Stylist
                  </p>
                  <a
                    href={`tel:${cleanPhoneHref}`}
                    className="mt-1 block font-serif text-xl font-bold text-espresso hover:text-burgundy transition-colors"
                  >
                    {settings.supportPhone}
                  </a>
                  <p className="text-xs text-espresso/65 mt-1">
                    Direct boutique support for orders, sizing &amp; urgent dispatch.
                  </p>
                  {whatsappDigits && (
                    <a
                      href={`https://wa.me/${whatsappDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-burgundy hover:underline"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Chat on WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-sand p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-taupe">
                    Email Concierge
                  </p>
                  <a
                    href={`mailto:${settings.supportEmail}`}
                    className="mt-1 block font-serif text-lg sm:text-xl font-bold text-espresso hover:text-burgundy transition-colors break-all"
                  >
                    {settings.supportEmail}
                  </a>
                  <p className="text-xs text-espresso/65 mt-1">
                    For custom bridal trousseaus, returns, exchanges &amp; bulk gifting.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-sand p-6 shadow-sm space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-taupe">
                    Boutique &amp; Store Address
                  </p>
                  <p className="mt-1 font-medium text-sm text-espresso">
                    {settings.storeAddress}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-sand/60 flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-champagne/20 text-espresso flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-taupe">
                    Boutique Hours
                  </p>
                  <p className="mt-1 text-sm text-espresso">
                    Monday – Saturday: 10:30 AM – 8:00 PM IST
                  </p>
                  <p className="text-xs text-espresso/65 mt-0.5">
                    Sunday appointments available by prior call.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-sand/60 flex items-center justify-between text-xs text-espresso/75">
                <span className="inline-flex items-center gap-2 font-medium">
                  <AtSign className="w-4 h-4 text-burgundy" />
                  {settings.instagramHandle}
                </span>
                <Link
                  href="/account"
                  className="font-semibold text-burgundy hover:underline"
                >
                  Track an Order &rarr;
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl border border-sand p-6 sm:p-8 shadow-sm">
              <h2 className="font-serif text-2xl font-bold text-espresso">
                Send Us a Message
              </h2>
              <p className="mt-1 text-sm text-espresso/65">
                Share your query below and our stylist team will reply via email or phone.
              </p>

              {submitted && (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700" />
                  <span>
                    Your email draft to{" "}
                    <strong className="font-semibold">{settings.supportEmail}</strong>{" "}
                    is ready. You can also call us directly at{" "}
                    <a href={`tel:${cleanPhoneHref}`} className="underline font-semibold">
                      {settings.supportPhone}
                    </a>
                    .
                  </span>
                </div>
              )}

              <form onSubmit={handleInquirySubmit} className="mt-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-espresso/75 mb-1.5"
                    >
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ananya Sharma"
                      className="w-full rounded-xl border border-sand bg-[#FAF8F4] px-4 py-3 text-sm text-espresso focus:outline-none focus:border-burgundy"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-semibold uppercase tracking-wider text-espresso/75 mb-1.5"
                    >
                      Mobile Number
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 7678227838"
                      className="w-full rounded-xl border border-sand bg-[#FAF8F4] px-4 py-3 text-sm text-espresso focus:outline-none focus:border-burgundy"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs font-semibold uppercase tracking-wider text-espresso/75 mb-1.5"
                  >
                    Inquiry Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full rounded-xl border border-sand bg-[#FAF8F4] px-4 py-3 text-sm text-espresso focus:outline-none focus:border-burgundy"
                  >
                    <option value="Order & Shipping Help">Order &amp; Shipping Help</option>
                    <option value="Bridal & Festive Styling">Bridal &amp; Festive Styling</option>
                    <option value="Size & Blouse Customization">Size &amp; Blouse Customization</option>
                    <option value="Returns & Exchanges">Returns &amp; Exchanges</option>
                    <option value="Bulk / Wedding Trousseau">Bulk / Wedding Trousseau</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold uppercase tracking-wider text-espresso/75 mb-1.5"
                  >
                    How Can We Help?
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Mention your product name, order number (if any), size, or wedding date..."
                    className="w-full rounded-xl border border-sand bg-[#FAF8F4] px-4 py-3 text-sm text-espresso focus:outline-none focus:border-burgundy resize-y"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <p className="text-xs text-espresso/60">
                    Writes directly to {settings.supportEmail}
                  </p>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-full bg-burgundy text-ivory px-7 py-3 text-xs font-semibold uppercase tracking-wider hover:bg-burgundy/90 transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send Message
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
