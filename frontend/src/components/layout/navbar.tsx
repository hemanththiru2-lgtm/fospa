"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Menu, Search, ShoppingBag, User, X, ChevronRight } from "lucide-react";
import { storeConfig } from "@/lib/config";
import { getCategories } from "@/services/catalog";
import { useCart } from "@/hooks/use-cart";
import { useFavorites } from "@/hooks/use-favorites";
import type { Category } from "@/types/storefront";

const PRIMARY_LINKS = [
  { label: "Home", href: "/" },
  { label: "Men", href: "/men", group: "men" as const },
  { label: "Teens", href: "/teens", group: "teens" as const },
  { label: "Boys", href: "/boys", group: "boys" as const },
  { label: "New Arrivals", href: "/new-arrivals" },
  { label: "Contact", href: "/contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount, openCart, isHydrated } = useCart();
  const { count: favCount } = useFavorites();

  const [hoveredGroup, setHoveredGroup] = useState<"men" | "teens" | "boys" | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const categories = getCategories();
  const activeMegaCategory: Category | undefined = hoveredGroup
    ? categories.find((c) => c.genderGroup === hoveredGroup)
    : undefined;

  const closeMenus = () => {
    setMobileOpen(false);
    setHoveredGroup(null);
    setSearchOpen(false);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    closeMenus();
    router.push(`/shop?search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <>
    <header
      className="sticky top-0 z-40 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-b border-[var(--border-hairline)]"
      onMouseLeave={() => setHoveredGroup(null)}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Mobile Menu Trigger */}
        <div className="flex items-center gap-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 -ml-2 text-[var(--ink-primary)] hover:opacity-70 transition-opacity"
          >
            <Menu className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        {/* Brand Wordmark */}
        <Link
          href="/"
          className="font-display text-2xl sm:text-[28px] tracking-[0.22em] font-semibold text-[var(--ink-primary)] uppercase select-none"
        >
          {storeConfig.appName}
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-8"
        >
          {PRIMARY_LINKS.map((link) => {
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);

            return (
              <div
                key={link.href}
                onMouseEnter={() =>
                  setHoveredGroup(link.group ?? null)
                }
                className="relative py-5"
              >
                <Link
                  href={link.href}
                  className={`text-xs tracking-[0.14em] uppercase transition-colors ${
                    isActive
                      ? "text-[var(--ink-primary)] font-semibold"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {link.label}
                </Link>
                {isActive && (
                  <span className="absolute bottom-3.5 left-0 right-0 h-[1.5px] bg-[var(--ink-primary)]" />
                )}
              </div>
            );
          })}
        </nav>

        {/* Utility Actions */}
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Search products"
            className="p-2 text-[var(--ink-primary)] hover:opacity-70 transition-opacity flex items-center gap-1.5"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.5} />
            <span className="hidden md:inline text-xs tracking-[0.12em] uppercase">
              Search
            </span>
          </button>

          <Link
            href="/favorites"
            aria-label="Saved favorites"
            className="relative p-2 text-[var(--ink-primary)] hover:opacity-70 transition-opacity flex items-center gap-1.5"
          >
            <Heart className="w-[18px] h-[18px]" strokeWidth={1.5} />
            {isHydrated && favCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-semibold bg-[var(--ink-primary)] text-[var(--bg-canvas)] rounded-full tabular-nums">
                {favCount}
              </span>
            )}
          </Link>

          <Link
            href="/account"
            aria-label="Customer account"
            className="p-2 text-[var(--ink-primary)] hover:opacity-70 transition-opacity flex items-center gap-1.5"
          >
            <User className="w-[18px] h-[18px]" strokeWidth={1.5} />
            <span className="hidden md:inline text-xs tracking-[0.12em] uppercase">
              Account
            </span>
          </Link>

          <button
            type="button"
            onClick={openCart}
            aria-label="Open shopping bag"
            data-testid="cart-button"
            className="relative p-2 text-[var(--ink-primary)] hover:opacity-70 transition-opacity flex items-center gap-1.5"
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.5} />
            <span className="hidden md:inline text-xs tracking-[0.12em] uppercase">
              Bag
            </span>
            {isHydrated && itemCount > 0 && (
              <span
                data-testid="cart-badge"
                className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-semibold bg-[var(--ink-primary)] text-[var(--bg-canvas)] rounded-full tabular-nums"
              >
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Desktop Mega-Menu */}
      <AnimatePresence>
        {activeMegaCategory && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="hidden lg:block absolute left-0 right-0 top-full bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] shadow-sm"
          >
            <div className="max-w-7xl mx-auto px-8 py-8 grid grid-cols-12 gap-8 items-center">
              <div className="col-span-4 space-y-4">
                <p className="text-[11px] tracking-[0.16em] uppercase text-[var(--ink-muted)]">
                  {activeMegaCategory.name}&apos;s Department
                </p>
                <h3 className="font-display text-2xl text-[var(--ink-primary)]">
                  Refined {activeMegaCategory.name}&apos;s Wardrobe
                </h3>
                <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                  {activeMegaCategory.description}
                </p>
                <Link
                  href={`/${activeMegaCategory.slug}`}
                  onClick={closeMenus}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] font-semibold border-b border-[var(--ink-primary)] pb-0.5 hover:opacity-70 transition-opacity"
                >
                  Shop All {activeMegaCategory.name}
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="col-span-4 border-l border-[var(--border-hairline)] pl-8 space-y-3">
                <p className="text-[11px] tracking-[0.16em] uppercase text-[var(--ink-muted)]">
                  Categories
                </p>
                <ul className="space-y-2.5">
                  {activeMegaCategory.subcategories.map((sub) => (
                    <li key={sub.slug}>
                      <Link
                        href={`/${activeMegaCategory.slug}?category=${sub.slug}`}
                        onClick={closeMenus}
                        className="text-sm text-[var(--ink-primary)] hover:underline underline-offset-4"
                      >
                        {sub.name}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      href={`/shop?gender=${activeMegaCategory.genderGroup}&new=true`}
                      onClick={closeMenus}
                      className="text-sm text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    >
                      New Arrivals in {activeMegaCategory.name}
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="col-span-4 flex justify-end">
                <Link
                  href={`/${activeMegaCategory.slug}`}
                  className="group relative w-52 aspect-[3/4] overflow-hidden bg-[var(--bg-subtle)]"
                >
                  <Image
                    src={activeMegaCategory.imageUrl}
                    alt={`${activeMegaCategory.name} collection`}
                    fill
                    sizes="208px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Overlay */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
          >
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3"
            >
              <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search linen shirts, chinos, hoodies, product codes..."
                autoFocus
                className="w-full bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none py-1.5"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em] hover:opacity-90 transition-opacity shrink-0"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </header>

      {/* Mobile Drawer (outside header so backdrop-blur doesn't trap fixed positioning) */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              className="fixed inset-y-0 left-0 z-50 w-[84%] max-w-sm bg-[var(--bg-canvas)] border-r border-[var(--border-hairline)] flex flex-col lg:hidden"
            >
              <div className="px-5 h-16 flex items-center justify-between border-b border-[var(--border-hairline)]">
                <span className="font-display text-xl tracking-[0.22em] font-semibold uppercase">
                  {storeConfig.appName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 -mr-2 text-[var(--ink-primary)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
                <form
                  onSubmit={handleSearchSubmit}
                  className="flex items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
                >
                  <Search className="w-4 h-4 text-[var(--ink-muted)] mr-2 shrink-0" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search apparel..."
                    className="w-full text-sm bg-transparent focus:outline-none"
                  />
                </form>

                <ul className="space-y-1">
                  {PRIMARY_LINKS.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={closeMenus}
                        className="flex items-center justify-between py-3 border-b border-[var(--border-hairline)] text-sm tracking-[0.12em] uppercase text-[var(--ink-primary)]"
                      >
                        <span>{link.label}</span>
                        <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" />
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      href="/shop"
                      onClick={closeMenus}
                      className="flex items-center justify-between py-3 border-b border-[var(--border-hairline)] text-sm tracking-[0.12em] uppercase text-[var(--ink-primary)]"
                    >
                      <span>Shop All</span>
                      <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/favorites"
                      onClick={closeMenus}
                      className="flex items-center justify-between py-3 border-b border-[var(--border-hairline)] text-sm tracking-[0.12em] uppercase text-[var(--ink-primary)]"
                    >
                      <span>Favorites ({isHydrated ? favCount : 0})</span>
                      <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/account"
                      onClick={closeMenus}
                      className="flex items-center justify-between py-3 border-b border-[var(--border-hairline)] text-sm tracking-[0.12em] uppercase text-[var(--ink-primary)]"
                    >
                      <span>My Account</span>
                      <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/cart"
                      onClick={closeMenus}
                      className="flex items-center justify-between py-3 border-b border-[var(--border-hairline)] text-sm tracking-[0.12em] uppercase text-[var(--ink-primary)]"
                    >
                      <span>Shopping Bag ({isHydrated ? itemCount : 0})</span>
                      <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" />
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="p-5 border-t border-[var(--border-hairline)] text-xs text-[var(--ink-secondary)] space-y-1">
                <p className="uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  Direct-to-Consumer Support
                </p>
                <p>{storeConfig.supportEmail}</p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
