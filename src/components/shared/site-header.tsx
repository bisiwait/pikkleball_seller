import Link from "next/link";
import { ENABLED_SPORTS } from "@/lib/sports";
import { getDestinationCountry } from "@/lib/shipping/server";
import { DestinationSelector } from "@/components/shared/destination-selector";

export async function SiteHeader() {
  const destination = await getDestinationCountry();

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="shrink-0 text-sm font-semibold tracking-tight">
          GearCompare
        </Link>
        <div className="flex items-center gap-4">
          <DestinationSelector value={destination} className="hidden sm:inline-flex" />
          <nav className="flex items-center gap-4">
            <Link
              href="/pickleball"
              className="text-sm text-zinc-600 transition-colors hover:text-zinc-900"
            >
              Pickleball
            </Link>
            {ENABLED_SPORTS.filter((sport) => sport.slug !== "pickleball").map(
              (sport) => (
                <Link
                  key={sport.slug}
                  href={`/${sport.slug}`}
                  className="text-sm text-zinc-400"
                >
                  {sport.name}
                </Link>
              ),
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
