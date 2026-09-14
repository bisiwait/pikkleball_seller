import { redirect } from "next/navigation";

interface SportPageProps {
  params: Promise<{ sport: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SportPage({
  params,
  searchParams,
}: SportPageProps) {
  const { sport } = await params;

  if (sport === "pickleball") {
    const query = new URLSearchParams();
    const sp = await searchParams;
    for (const [key, value] of Object.entries(sp)) {
      if (typeof value === "string") query.set(key, value);
    }
    const qs = query.toString();
    redirect(qs ? `/pickleball?${qs}` : "/pickleball");
  }

  redirect("/pickleball");
}
