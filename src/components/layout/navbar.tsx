"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Bookmark, Compass, Film, Home, Menu, Search, Tv } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import {
  AppearanceSettingsInline,
  SettingsDialog,
} from "@/components/settings/settings-dialog";
import { CommandSearch } from "./command-search";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/discover", label: "Discover", icon: Compass },
  {
    href: "/browse?type=movie",
    match: "/browse",
    type: "movie",
    label: "Movies",
    icon: Film,
  },
  {
    href: "/browse?type=tv",
    match: "/browse",
    type: "tv",
    label: "Series",
    icon: Tv,
  },
  { href: "/watchlist", label: "Watchlist", icon: Bookmark },
];

export function Navbar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const browseType = searchParams.get("type") === "tv" ? "tv" : "movie";

  const [searchOpen, setSearchOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const isHeroRoute =
    pathname === "/" ||
    pathname.startsWith("/movie/") ||
    pathname.startsWith("/tv/");

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isNavItemActive = (item: (typeof NAV_ITEMS)[number]) => {
    if (item.href === "/") return pathname === "/";
    if (item.match === "/browse") {
      return pathname.startsWith("/browse") && browseType === item.type;
    }
    return pathname.startsWith(item.href);
  };

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-300 m3-ease-emphasized",
          scrolled ? "py-2" : "py-3"
        )}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <div
            className={cn(
              "flex h-14 items-center justify-between rounded-full px-3 ring-1 ring-outline-variant transition-all duration-300 m3-ease-emphasized sm:px-5 md:h-16",
              !scrolled && isHeroRoute
                ? "bg-surface-container-high shadow-elevation-1"
                : "bg-surface-container shadow-elevation-2"
            )}
          >
            {/* Brand */}
            <Link
              href="/"
              className="group flex shrink-0 items-center rounded-full px-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="font-[family-name:var(--font-brand)] text-[22px] font-semibold leading-none tracking-[0.06em] text-on-surface lowercase transition-colors group-hover:text-primary">
                sync
              </span>
            </Link>

            {/* Desktop M3 Navigation Pill Bar */}
            <nav
              className="hidden items-center gap-1 md:flex"
              aria-label="Main navigation"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = isNavItemActive(item);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "m3-state-layer m3-label-large isolate inline-flex h-10 items-center gap-2 rounded-full px-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                      isActive
                        ? "text-on-secondary-container"
                        : "text-on-surface-variant hover:text-on-surface"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="m3-navbar-active-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 -z-10 rounded-full bg-secondary-container"
                      />
                    )}
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Right Controls */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {/* M3 Docked Search Pill */}
              <Button
                variant="ghost"
                size="default"
                onClick={() => setSearchOpen(true)}
                aria-label="Search movies and series"
                className="m3-label-large h-10 w-10 gap-2.5 rounded-full border border-outline bg-surface-container-highest px-0 text-on-surface hover:bg-surface-container-highest sm:w-auto sm:px-4"
              >
                <Search className="h-4 w-4 shrink-0 text-on-surface-variant" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="m3-label-small hidden rounded-xs border border-outline-variant bg-surface-container px-1.5 py-0.5 font-mono text-on-surface-variant lg:inline">
                  ⌘K
                </kbd>
              </Button>

              {/* Settings Menu */}
              <SettingsDialog />

              {/* Mobile Navigation Drawer */}
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-10 w-10 rounded-full border border-outline bg-surface-container-highest text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface md:hidden"
                      aria-label="Open menu"
                    />
                  }
                >
                  <Menu className="h-5 w-5" />
                </SheetTrigger>
                <SheetContent
                  side="right"
                  className="overflow-y-auto rounded-l-3xl bg-surface-container-low px-4 pb-8 shadow-elevation-4"
                >
                  <SheetHeader className="px-2 pt-4 pb-2">
                    <SheetTitle className="font-[family-name:var(--font-brand)] text-[22px] font-semibold leading-none tracking-[0.06em] text-on-surface lowercase">
                      sync
                    </SheetTitle>
                  </SheetHeader>

                  <div className="mt-2 flex flex-col gap-1">
                    {NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const isActive = isNavItemActive(item);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => setMobileOpen(false)}
                          className={cn(
                            "m3-state-layer m3-label-large flex h-12 items-center gap-3.5 rounded-full px-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                            isActive
                              ? "bg-secondary-container text-on-secondary-container"
                              : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                          )}
                        >
                          <Icon className="h-5 w-5 shrink-0" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>

                  <Separator className="my-3" />

                  <div className="px-2">
                    <AppearanceSettingsInline />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>

      {/* Material 3 Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant bg-surface-container px-2 pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="mx-auto grid h-20 max-w-md grid-cols-5 items-center gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = isNavItemActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className="group flex flex-col items-center justify-center gap-1 py-1 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span
                  className={cn(
                    "m3-state-layer isolate flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200",
                    isActive
                      ? "text-on-secondary-container"
                      : "text-on-surface-variant group-hover:text-on-surface"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="m3-bottom-nav-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 -z-10 rounded-full bg-secondary-container"
                    />
                  )}
                  <Icon className="h-6 w-6" />
                </span>
                <span
                  className={cn(
                    "m3-label-medium transition-colors",
                    isActive ? "text-on-surface" : "text-on-surface-variant"
                  )}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
