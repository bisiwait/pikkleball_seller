import { redirect } from "next/navigation";

interface GearDetailRedirectProps {
  params: Promise<{ sport: string; slug: string }>;
}

export default async function GearDetailRedirect({
  params,
}: GearDetailRedirectProps) {
  const { sport, slug } = await params;

  if (sport === "pickleball") {
    redirect(`/pickleball/${slug}`);
  }

  redirect("/pickleball");
}
