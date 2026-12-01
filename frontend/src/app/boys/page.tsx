import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogView } from "@/components/catalog/catalog-view";

export const metadata: Metadata = {
  title: "Boys' Collection",
  description:
    "Explore FOSPA Boys' combed cotton polos, breathable poplin shirts, and durable heritage chino shorts.",
};

export default function BoysPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-14">Loading...</div>}>
      <CatalogView
        eyebrow="Department · 03"
        title="Boys' Collection"
        description="Soft super-combed cotton polos and durable brushed twill shorts engineered for all-day movement."
        lockedGender="boys"
      />
    </Suspense>
  );
}
