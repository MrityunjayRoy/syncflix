"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Bookmark, Compass, Film, Menu, Search, Tv } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { CommandSearch } from "./command-search";
import { CoreStatusDialog } from "./core-status-dialog";

const NAV_ITEMS = [
  { href: "/", label: "Discover", icon: Compass },
  { href: "/browse?type=movie", match: "/browse", type: "movie", label: "Movies", icon: Film },
  { href: "/browse?type=tv", match: "/browse", type: "tv", label: "Series", icon: Tv },
  { href: "/watchlist", label: "Watchlist", icon: Bookmark },
];

export function Navbar() {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-500",
          scrolled ? "py-3" : "py-5"
        )}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <div
            className={cn(
              "flex items-center justify-between rounded-full px-4 py-2.5 transition-all duration-500 sm:px-6",
              scrolled
                ? "glass-surface border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
                : "border border-transparent bg-gradient-to-b from-black/60 to-transparent"
            )}
          >
            {/* Brand */}
            <Link
              href="/"
              className="group flex items-center gap-2.5 focus:outline-none"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-40" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
              </span>
              <span className="font-heading text-base font-bold tracking-[0.22em] text-foreground transition-colors group-hover:text-accent sm:text-lg">
                SYNCFLIX
              </span>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.match ?? item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "relative rounded-full px-4 py-1.5 text-xs font-medium tracking-wide transition-colors",
                      isActive
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="navbar-active-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 -z-10 rounded-full border border-white/12 bg-white/[0.07]"
                      />
                    )}
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSearchOpen(true)}
                className="h-8 gap-2 rounded-full border-white/10 bg-white/[0.03] px-3 text-xs text-muted-foreground hover:border-white/20 hover:bg-white/[0.07] hover:text-foreground"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="hidden rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground lg:inline">
                  ⌘K
                </kbd>
              </Button>

              <CoreStatusDialog />

              {/* Mobile Menu */}
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-full md:hidden"
                      aria-label="Open menu"
                    />
                  }
                >
                  <Menu className="h-4 w-4" />
                </SheetTrigger>
                <SheetContent
                  side="right"
                  className="border-white/10 bg-[#08080c]/95 backdrop-blur-2xl"
                >
                  <SheetHeader>
                    <SheetTitle className="font-heading tracking-[0.2em] text-left">
                      SYNCFLIX
                    </SheetTitle>
                  </SheetHeader>
                  <div className="mt-6 flex flex-col gap-2">
                    {NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-3 rounded-xl border border-white/6 bg-white/[0.02] px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-white/[0.06]"
                        >
                          <Icon className="h-4 w-4 text-accent" />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>

      <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
