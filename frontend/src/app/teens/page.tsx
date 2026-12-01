import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogView } from "@/components/catalog/catalog-view";

export const metadata: Metadata = {
  title: "Teens' Collection",
  description:
    "Explore FOSPA Teens' heavyweight French terry hoodies, washed denim jackets, and relaxed overshirts.",
};

export default function TeensPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-14">Loading...</div>}>
      <CatalogView
        eyebrow="Department · 02"
        title="Teens' Collection"
        description="Relaxed proportions, heavyweight French terry fleece, and washed utility denim crafted for active everyday style."
        lockedGender="teens"
      />
    </Suspense>
  );
}
