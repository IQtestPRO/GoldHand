import Script from "next/script";

import { TradingPlatform } from "@/components/trading-platform";
import { getHomeJsonLd, getHomeMetadata } from "@/lib/server/seo";

export const dynamic = "force-dynamic";
export const metadata = getHomeMetadata();

export default async function DashboardPage() {
  return (
    <>
      <Script
        id="gold-hand-home-structured-data"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(getHomeJsonLd()) }}
      />
      <TradingPlatform section="dashboard" />
    </>
  );
}
