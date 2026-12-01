"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { storeConfig } from "@/lib/config";
import { ProductCard } from "@/components/catalog/product-card";
import { SectionHeader } from "@/components/ui/section-header";
import type { Category, EditorialCollection, Product } from "@/types/storefront";

interface HomeViewProps {
  categories: Category[];
  collections: EditorialCollection[];
  newArrivals: Product[];
  bestSellers: Product[];
}

export function HomeView({
  categories,
  collections,
  newArrivals,
  bestSellers,
}: HomeViewProps) {
  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative w-full min-h-[70vh] sm:min-h-[82vh] flex items-end lg:items-center overflow-hidden bg-[#ded8ce]">
        <Image
          src="/images/hero-editorial.jpg"
          alt="FOSPA Men's and Boys' Tailored Essentials"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[62%_center] sm:object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent lg:bg-gradient-to-r lg:from-black/60 lg:via-black/25 lg:to-transparent" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-20">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="max-w-xl space-y-4 sm:space-y-5 text-[var(--bg-canvas)]"
          >
            <p className="text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-[#e6e0d6]">
              Season 2026 &middot; Men, Teens &amp; Boys
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.06] tracking-tight">
              Quiet Craft for Every Generation.
            </h1>
            <p className="text-sm sm:text-base text-[#ebe7df] leading-relaxed max-w-md">
              Breathable linens, combed cotton twill, and relaxed everyday silhouettes
              tailored directly in our own manufacturing atelier.
            </p>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3 pt-2">
              <Link
                href="/shop"
                className="px-4 sm:px-7 py-3.5 bg-[var(--bg-canvas)] text-[var(--ink-primary)] text-[11px] sm:text-xs uppercase tracking-[0.14em] font-semibold hover:bg-[var(--bg-stone)] transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>Shop All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/new-arrivals"
                className="px-4 sm:px-7 py-3.5 border border-[var(--bg-canvas)]/80 text-[var(--bg-canvas)] text-[11px] sm:text-xs uppercase tracking-[0.14em] font-medium hover:bg-white/10 transition-colors text-center"
              >
                New Arrivals
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Shop by Category (Men / Teens / Boys) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-24">
        <SectionHeader
          eyebrow="Departments"
          title="Shop by Category"
          description="Thoughtfully scaled fits crafted for men, teens, and younger boys."
          actionLabel="View All Apparel"
          actionHref="/shop"
        />

        <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/${cat.slug}`}
              className="group block"
            >
              <div className="relative aspect-[4/5] md:aspect-[3/4] w-full overflow-hidden bg-[var(--bg-subtle)] mb-3.5 sm:mb-4">
                <Image
                  src={cat.imageUrl}
                  alt={`${cat.name} fashion collection`}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-[var(--bg-canvas)]">
                  <div>
                    <p className="text-[10px] tracking-[0.18em] uppercase text-[#e6e0d6]">
                      Explore
                    </p>
                    <h3 className="font-display text-3xl">{cat.name}</h3>
                  </div>
                  <span className="w-9 h-9 border border-white/60 flex items-center justify-center group-hover:bg-white group-hover:text-[var(--ink-primary)] transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
              <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                {cat.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. New Arrivals */}
      <section className="bg-[var(--bg-surface)] border-y border-[var(--border-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <SectionHeader
            eyebrow="Just Landed"
            title="New Arrivals"
            description="Latest seasonal weaves and tailored silhouettes straight from our looms."
            actionLabel="Shop All New"
            actionHref="/new-arrivals"
          />

          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Featured Collections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <SectionHeader
          eyebrow="Curated Edits"
          title="Featured Collections"
          description="Focused capsules built around breathable natural fibres and enduring construction."
        />

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {collections.map((collection) => (
            <Link
              key={collection.id}
              href={collection.href}
              className="group border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--bg-subtle)]">
                <Image
                  src={collection.imageUrl}
                  alt={collection.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-6 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <p className="text-[10px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                    {collection.eyebrow}
                  </p>
                  <h3 className="font-display text-2xl text-[var(--ink-primary)]">
                    {collection.title}
                  </h3>
                  <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                    {collection.subtitle}
                  </p>
                </div>
                <span className="pt-4 inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] font-semibold text-[var(--ink-primary)]">
                  Explore Edit <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Best-Selling Products */}
      <section className="bg-[var(--bg-surface)] border-t border-[var(--border-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <SectionHeader
            eyebrow="Customer Favourites"
            title="Best Sellers"
            description="Our most reordered staples across everyday shirts, chinos, and junior polos."
            actionLabel="Browse Best Sellers"
            actionHref="/shop?sort=popularity"
          />

          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 7. Brand Introduction / Craftsmanship */}
      <section className="bg-[var(--bg-subtle)] border-y border-[var(--border-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-stone)]">
            <Image
              src="/images/brand-craftsmanship.jpg"
              alt="FOSPA natural fabrics, linen, twill, and tailoring craftsmanship"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="lg:col-span-6 space-y-6">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              About FOSPA
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal leading-tight">
              Manufactured with Intention. Built to Outlast Seasons.
            </h2>
            <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed">
              As both manufacturer and direct-to-consumer label, FOSPA oversees every
              yard of yarn, enzyme wash, and single-needle stitch. The result is honest
              pricing and enduring comfort for men, teens, and boys.
            </p>
            <ul className="space-y-2.5 text-sm text-[var(--ink-primary)]">
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[var(--accent-olive)] shrink-0" />
                <span>Pre-washed natural cottons and breathable flax linens</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[var(--accent-olive)] shrink-0" />
                <span>Age-calibrated proportions across Men&apos;s, Teens&apos;, and Boys&apos; fits</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[var(--accent-olive)] shrink-0" />
                <span>Personalised WhatsApp confirmation &amp; verified UPI settlement</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 8. Social Lookbook Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              Community Journal
            </p>
            <h2 className="font-display text-3xl text-[var(--ink-primary)]">
              Worn in Daily Life &middot; {storeConfig.instagramHandle}
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-xs uppercase tracking-[0.14em] font-semibold border-b border-[var(--ink-primary)] pb-0.5 self-start sm:self-auto"
          >
            Shop Featured Looks
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {[
            { src: "/images/prod-men-linen-shirt.jpg", href: "/products/atelier-pure-linen-mandarin-shirt", label: "Linen Shirt" },
            { src: "/images/prod-men-overshirt.jpg", href: "/products/structured-twill-utility-overshirt", label: "Twill Overshirt" },
            { src: "/images/prod-teens-hoodie.jpg", href: "/products/heavyweight-boxy-french-terry-hoodie", label: "French Terry Hoodie" },
            { src: "/images/prod-boys-polo.jpg", href: "/products/junior-tipped-pique-cotton-polo", label: "Junior Cotton Polo" },
          ].map((tile) => (
            <Link
              key={tile.href}
              href={tile.href}
              className="group relative aspect-[3/4] overflow-hidden bg-[var(--bg-subtle)]"
            >
              <Image
                src={tile.src}
                alt={tile.label}
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-end p-4">
                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[11px] uppercase tracking-[0.14em] text-white font-medium">
                  View {tile.label} &rarr;
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
