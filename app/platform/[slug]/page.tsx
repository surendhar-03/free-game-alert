import { notFound } from "next/navigation";
import { platforms } from "@/lib/model";
import Feed from "@/components/Feed";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === "prime")
    return (
      <section className="panel">
        <h1>Prime Gaming</h1>
        <p>Coming soon. No direct feed has been verified.</p>
      </section>
    );
  const result = platforms.safeParse(slug);
  if (!result.success) notFound();
  return <Feed shop={result.data} />;
}
