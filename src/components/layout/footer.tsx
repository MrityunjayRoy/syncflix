import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-white/8 bg-[#050507]">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 py-12 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-accent" />
            <span className="font-heading text-sm font-bold tracking-[0.22em]">
              SYNCFLIX
            </span>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
            Editorial cinema interface powered by TMDB metadata and the{" "}
            <span className="text-foreground">CinePro Core</span> OMSS streaming
            engine. Designed for personal &amp; home use.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-foreground">
            Discover
          </Link>
          <Link
            href="/browse?type=movie"
            className="transition-colors hover:text-foreground"
          >
            Movies
          </Link>
          <Link
            href="/browse?type=tv"
            className="transition-colors hover:text-foreground"
          >
            Series
          </Link>
          <Link
            href="/watchlist"
            className="transition-colors hover:text-foreground"
          >
            Watchlist
          </Link>
          <span className="text-white/20">•</span>
          <span className="text-accent/80">OMSS v1</span>
        </div>
      </div>
    </footer>
  );
}
