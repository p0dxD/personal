import Journal from "@/components/Journal";
import type { Options } from "@/components/PublicSite";
export default async function Page({ searchParams }: Options) {
  return <Journal es={(await searchParams).lang === "es"} tutorial={false} />;
}
