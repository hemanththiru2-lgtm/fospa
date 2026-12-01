import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogView } from "@/components/catalog/catalog-view";

export const metadata: Metadata = {
  title: "New Arrivals",
  description:
    "Discover the latest seasonal arrivals from FOSPA across Men's, Teens', and Boys' collections.",
};

export default function NewArrivalsPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-14">Loading...</div>}>
      <CatalogView
        eyebrow="Latest Release"
        title="New Arrivals"
        description="Newly milled linens, heavyweight terry, and everyday staples across Men's, Teens', and Boys' wardrobes."
        lockedNewArrival
      />
    </Suspense>
  );
}
