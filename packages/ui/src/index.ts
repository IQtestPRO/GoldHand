export const appTheme = {
  brand: "Gold Hand",
  colors: {
    background: "#06070a",
    surface: "#0f131a",
    elevated: "#141b24",
    stroke: "rgba(255,255,255,0.08)",
    gold: "#f5c96a",
    mint: "#5ed0b1",
    danger: "#ff7b72",
    text: "#f5f7fb",
    muted: "#99a4b5"
  },
  gradients: {
    hero: "radial-gradient(circle at top, rgba(245, 201, 106, 0.18), transparent 46%), linear-gradient(180deg, #0a0d12 0%, #06070a 100%)",
    glow: "0 0 0 1px rgba(255,255,255,0.06), 0 16px 60px rgba(0,0,0,0.32)"
  }
};

export const navigation = [
  { href: "/", label: "Dashboard" },
  { href: "/ai-committee", label: "AI Committee" },
  { href: "/trades", label: "Trades" },
  { href: "/strategy-lab", label: "Strategy Lab" },
  { href: "/risk-control", label: "Risk Control" },
  { href: "/connectors", label: "Connectors" },
  { href: "/settings", label: "Settings" },
  { href: "/audit-log", label: "Audit Log" }
];
