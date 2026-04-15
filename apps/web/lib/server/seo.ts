import type { Metadata } from "next";

import { homeFaqEntries, homeSeoDescription, homeSeoTitle } from "@/lib/home-copy";
import type { AppSection } from "@/lib/mock-data";
import { ensureWorkspaceEnvLoaded } from "@/lib/server/env";

ensureWorkspaceEnvLoaded();

const appName = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Gold Hand";
const siteDescription = homeSeoDescription;
const siteKeywords = [
  "plataforma de trading demo",
  "trading demo de ouro",
  "analise de ouro ao vivo",
  "xau usd ao vivo",
  "mesa de trading com ia",
  "binance demo",
  "plataforma de trading pt br",
  "simulador de trading com risco controlado",
  "painel de trading para ouro e forex",
  "bot de trading com auditoria"
];

const sectionMetadata: Record<Exclude<AppSection, "dashboard">, { title: string; description: string }> = {
  "ai-committee": {
    title: "Comite de IA",
    description: "Painel interno do Gold Hand para leitura do comite de IA e vies operacional."
  },
  trades: {
    title: "Trades",
    description: "Painel interno do Gold Hand para acompanhamento de ordens, fills e contexto operacional."
  },
  "strategy-lab": {
    title: "Strategy Lab",
    description: "Area interna do Gold Hand para estudo de setups, estrategia e iteracoes da mesa."
  },
  "risk-control": {
    title: "Controle de Risco",
    description: "Superficie interna do Gold Hand para guardrails, kill switch e revisao de exposicao."
  },
  connectors: {
    title: "Conectores Binance",
    description: "Area interna do Gold Hand para validar Binance Spot Demo e checar status operacional."
  },
  settings: {
    title: "Configuracoes",
    description: "Configuracoes internas do Gold Hand para ambiente, simbolos e preferencias operacionais."
  },
  "audit-log": {
    title: "Auditoria",
    description: "Painel interno do Gold Hand para trilha de auditoria, ambiente e eventos operacionais."
  }
};

export function getSiteUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export function getBaseMetadata(): Metadata {
  const siteUrl = getSiteUrl();
  const title = `${appName} | Mesa demo de trading para ouro e forex`;

  return {
    metadataBase: siteUrl,
    applicationName: appName,
    title: {
      default: title,
      template: `%s | ${appName}`
    },
    description: siteDescription,
    keywords: siteKeywords,
    alternates: {
      canonical: "/"
    },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url: siteUrl,
      siteName: appName,
      title,
      description: siteDescription
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: siteDescription
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1
      }
    }
  };
}

export function getHomeMetadata(): Metadata {
  const siteUrl = getSiteUrl();

  return {
    title: homeSeoTitle,
    description: homeSeoDescription,
    keywords: siteKeywords,
    alternates: {
      canonical: "/"
    },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url: siteUrl.toString(),
      siteName: appName,
      title: `${appName} | ${homeSeoTitle}`,
      description: homeSeoDescription
    },
    twitter: {
      card: "summary_large_image",
      title: `${appName} | ${homeSeoTitle}`,
      description: homeSeoDescription
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1
      }
    }
  };
}

export function getSectionMetadata(section: AppSection): Metadata {
  if (section === "dashboard") {
    return getHomeMetadata();
  }

  const metadata = sectionMetadata[section];

  return {
    title: metadata.title,
    description: metadata.description,
    alternates: {
      canonical: `/${section}`
    },
    robots: {
      index: false,
      follow: false,
      googleBot: {
        index: false,
        follow: false,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1
      }
    }
  };
}

export function getSiteJsonLd() {
  const siteUrl = getSiteUrl().toString();

  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: appName,
      url: siteUrl,
      description: siteDescription,
      inLanguage: "pt-BR"
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: appName,
      url: siteUrl,
      inLanguage: "pt-BR",
      description: siteDescription
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: appName,
      applicationCategory: "FinanceApplication",
      operatingSystem: "Web",
      url: siteUrl,
      inLanguage: "pt-BR",
      description: siteDescription,
      featureList: [
        "DEMO como ambiente padrao",
        "analise de ouro e forex em tempo real",
        "kill switch e auditoria operacional",
        "ativacao REAL protegida por confirmacao forte"
      ]
    }
  ];
}

export function getHomeJsonLd() {
  const siteUrl = getSiteUrl().toString();

  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: `${appName} | ${homeSeoTitle}`,
      url: siteUrl,
      description: homeSeoDescription,
      inLanguage: "pt-BR",
      isPartOf: {
        "@type": "WebSite",
        name: appName,
        url: siteUrl
      },
      about: [
        "plataforma de trading demo",
        "trading demo de ouro",
        "analise de ouro ao vivo",
        "xau usd ao vivo"
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: homeFaqEntries.map((entry) => ({
        "@type": "Question",
        name: entry.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: entry.answer
        }
      }))
    }
  ];
}
