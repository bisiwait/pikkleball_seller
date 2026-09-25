import { CompareShell } from "@/components/compare/compare-shell";
import { getSiteMarket } from "@/lib/market/server";

export default async function PickleballLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const market = await getSiteMarket();

  return (
    <CompareShell siteMarket={market}>
      <div className="pb-24">{children}</div>
    </CompareShell>
  );
}
