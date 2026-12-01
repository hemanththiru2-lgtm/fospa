import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogView } from "@/components/catalog/catalog-view";

export const metadata: Metadata = {
  title: "Shop All Apparel",
  description:
    "Browse the complete FOSPA direct-to-consumer clothing catalogue for Men, Teens, and Boys.",
};

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-14">Loading...</div>}>
      <CatalogView
        eyebrow="Complete Catalogue"
        title="All Apparel"
        description="Filter by department, garment category, size, colour, or price across our full direct-to-consumer collection."
      />
    </Suspense>
  );
}
