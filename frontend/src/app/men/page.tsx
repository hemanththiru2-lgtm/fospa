import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogView } from "@/components/catalog/catalog-view";

export const metadata: Metadata = {
  title: "Men's Collection",
  description:
    "Explore FOSPA Men's pure linen shirts, brushed oxfords, tailored stretch chinos, and utility overshirts.",
};

export default function MenPage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogView
        eyebrow="Department · 01"
        title="Men's Collection"
        description="Breathable European flax linens, structured twill overshirts, and tailored everyday chinos designed for modern comfort."
        lockedGender="men"
      />
    </Suspense>
  );
}

function CatalogSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 animate-pulse space-y-8">
      <div className="h-10 w-64 bg-[var(--bg-stone)]" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="aspect-[3/4] bg-[var(--bg-stone)]" />
        ))}
      </div>
    </div>
  );
}
