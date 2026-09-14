import { notFound } from "next/navigation";
import { getSportBySlug } from "@/lib/sports";

interface SportLayoutProps {
  children: React.ReactNode;
  params: Promise<{ sport: string }>;
}

export default async function SportLayout({
  children,
  params,
}: SportLayoutProps) {
  const { sport: sportSlug } = await params;
  const sport = getSportBySlug(sportSlug);

  if (!sport?.enabled) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-8">
        <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          {sport.name}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
          {sport.gearLabel} Price Comparison
        </h1>
      </div>
      {children}
    </div>
  );
}
