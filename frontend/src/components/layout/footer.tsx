"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { storeConfig } from "@/lib/config";
import { formatINR } from "@/lib/format";
import { apiFetch } from "@/services/api-client";

interface LiveStoreInfo {
  whatsapp_number?: string;
  support_email?: string;
  support_phone?: string;
  business_address?: string;
  instagram_handle?: string;
}

export function Footer() {
  const [liveInfo, setLiveInfo] = useState<LiveStoreInfo>({});

  useEffect(() => {
    apiFetch<LiveStoreInfo>("/store/info", { cache: "no-store" })
      .then(setLiveInfo)
      .catch(() => {});
  }, []);

  const instagram = liveInfo.instagram_handle || storeConfig.instagramHandle;
  const address = liveInfo.business_address || storeConfig.businessAddress;
  const whatsapp = liveInfo.whatsapp_number || storeConfig.whatsappNumber;
  const phone = liveInfo.support_phone || storeConfig.supportPhone;
  const email = liveInfo.support_email || storeConfig.supportEmail;

  return (
    <footer className="bg-[var(--ink-primary)] text-[var(--bg-canvas)] mt-auto border-t border-[var(--border-hairline)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Brand Column */}
        <div className="lg:col-span-4 space-y-4">
          <Link
            href="/"
            className="font-display text-2xl tracking-[0.22em] font-semibold uppercase inline-block"
          >
            {storeConfig.appName}
          </Link>
          <p className="text-sm text-[#c7c2b9] leading-relaxed max-w-sm">
            Thoughtfully manufactured everyday menswear, teen layers, and boys&apos;
            essentials—crafted directly from our looms to your wardrobe.
          </p>
          <p className="text-xs tracking-[0.14em] uppercase text-[#9b958b]">
            Instagram: {instagram}
          </p>
        </div>

        {/* Departments */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-[11px] tracking-[0.16em] uppercase text-[#9b958b]">
            Shop
          </h3>
          <ul className="space-y-2.5 text-sm text-[#e5e1d8]">
            <li>
              <Link href="/men" className="hover:text-white transition-colors">
                Men
              </Link>
            </li>
            <li>
              <Link href="/teens" className="hover:text-white transition-colors">
                Teens
              </Link>
            </li>
            <li>
              <Link href="/boys" className="hover:text-white transition-colors">
                Boys
              </Link>
            </li>
            <li>
              <Link href="/new-arrivals" className="hover:text-white transition-colors">
                New Arrivals
              </Link>
            </li>
            <li>
              <Link href="/shop" className="hover:text-white transition-colors">
                All Essentials
              </Link>
            </li>
          </ul>
        </div>

        {/* Policies */}
        <div className="lg:col-span-3 space-y-3">
          <h3 className="text-[11px] tracking-[0.16em] uppercase text-[#9b958b]">
            Customer Care
          </h3>
          <ul className="space-y-2.5 text-sm text-[#e5e1d8]">
            <li>
              <Link href="/account" className="hover:text-white transition-colors">
                My Account
              </Link>
            </li>
            <li>
              <Link href="/track-order" className="hover:text-white transition-colors">
                Track Order
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white transition-colors">
                Contact &amp; Support
              </Link>
            </li>
            <li>
              <Link href="/policies/shipping" className="hover:text-white transition-colors">
                Shipping Policy
              </Link>
            </li>
            <li>
              <Link href="/policies/returns" className="hover:text-white transition-colors">
                Returns &amp; Exchanges
              </Link>
            </li>
            <li>
              <Link href="/policies/privacy" className="hover:text-white transition-colors">
                Privacy Policy
              </Link>
            </li>
          </ul>
          <p className="text-xs text-[#9b958b] pt-2">
            Standard shipping {formatINR(storeConfig.shipping.flatFee)} · Free above{" "}
            {formatINR(storeConfig.shipping.freeThreshold)} (placeholder policy)
          </p>
        </div>

        {/* Configurable Contact Details */}
        <div className="lg:col-span-3 space-y-3">
          <h3 className="text-[11px] tracking-[0.16em] uppercase text-[#9b958b]">
            Atelier &amp; Contact
          </h3>
          <div className="space-y-2 text-sm text-[#e5e1d8]">
            <p className="leading-relaxed text-[#c7c2b9]">
              {address}
            </p>
            <p>
              <span className="text-[#9b958b]">WhatsApp:</span>{" "}
              {whatsapp}
            </p>
            <p>
              <span className="text-[#9b958b]">Phone:</span>{" "}
              {phone}
            </p>
            <p>
              <span className="text-[#9b958b]">Email:</span>{" "}
              {email}
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-[#2a2927]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#9b958b]">
          <p>&copy; {new Date().getFullYear()} {storeConfig.appName}. Direct-to-Consumer Apparel.</p>
          <p>Prices inclusive of applicable taxes · Currency: {storeConfig.currencyCode}</p>
        </div>
      </div>
    </footer>
  );
}
