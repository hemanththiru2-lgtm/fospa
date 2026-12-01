import type { Metadata } from "next";
import "./globals.css";
import { storeConfig } from "@/lib/config";
import { CartProvider } from "@/hooks/use-cart";
import { StorefrontShell } from "@/components/layout/storefront-shell";

export const metadata: Metadata = {
  title: {
    default: `${storeConfig.appName} — Men's, Teens' & Boys' Contemporary Fashion`,
    template: `%s | ${storeConfig.appName}`,
  },
  description:
    "FOSPA crafts thoughtfully tailored everyday essentials for men, teens, and boys. Breathable natural fabrics, modern fits, and direct-to-consumer craftsmanship.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)] font-sans selection:bg-[var(--ink-primary)] selection:text-[var(--bg-canvas)]">
        <CartProvider>
          <StorefrontShell>{children}</StorefrontShell>
        </CartProvider>
      </body>
    </html>
  );
}
