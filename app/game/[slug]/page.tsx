import Detail from "@/components/Detail";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,110}$/.test(slug)) notFound();
  return <Detail slug={slug} />;
}
