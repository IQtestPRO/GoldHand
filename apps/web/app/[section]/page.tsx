import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TradingPlatform } from "@/components/trading-platform";
import { sidebarSections, type AppSection } from "@/lib/mock-data";
import { getSectionMetadata } from "@/lib/server/seo";

const routedSections = sidebarSections.filter((section): section is Exclude<AppSection, "dashboard"> => section !== "dashboard");

function resolveSection(section: string) {
  if (!routedSections.includes(section as Exclude<AppSection, "dashboard">)) {
    notFound();
  }

  return section as Exclude<AppSection, "dashboard">;
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ section: string }>;
}): Promise<Metadata> {
  const { section } = await params;
  const normalized = resolveSection(section);
  return getSectionMetadata(normalized);
}

export default async function SectionPage({
  params
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const normalized = resolveSection(section);

  return <TradingPlatform section={normalized} />;
}
