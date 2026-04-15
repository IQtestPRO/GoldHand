"use client";

import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Panel({
  children,
  className,
  title,
  subtitle,
  action
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <section className={cn("section-shell overflow-hidden p-5 sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="space-y-1">
            {title ? <h3 className="text-lg font-semibold tracking-tight text-white">{title}</h3> : null}
            {subtitle ? <p className="max-w-xl text-sm text-muted">{subtitle}</p> : null}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function SectionIntro({
  eyebrow,
  title,
  description,
  action
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        <span className="chip border-gold/20 bg-gold/10 text-gold">{eyebrow}</span>
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1>
          <p className="max-w-3xl text-sm leading-6 text-muted sm:text-base">{description}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "neutral"
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "neutral" | "positive" | "danger" | "gold";
}) {
  const toneClass =
    tone === "positive"
      ? "border-demo/20 bg-demo/10 text-demo"
      : tone === "danger"
        ? "border-real/20 bg-real/10 text-real"
        : tone === "gold"
          ? "border-gold/20 bg-gold/10 text-gold"
          : "border-white/10 bg-white/[0.03] text-white";

  return (
    <div className="glass-panel group rounded-3xl p-5 transition duration-300 hover:-translate-y-0.5 hover:border-white/15">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-[0.24em] text-muted">{label}</p>
          <span className={cn("rounded-full border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.2em]", toneClass)}>
            agora
          </span>
        </div>
        <div className="space-y-1">
          <p className="text-2xl font-semibold text-white">{value}</p>
          <p className="text-sm text-muted">{hint}</p>
        </div>
      </div>
    </div>
  );
}

export function StatusChip({
  label,
  tone = "neutral",
  compact = false
}: {
  label: string;
  tone?: "neutral" | "positive" | "danger" | "gold";
  compact?: boolean;
}) {
  const toneClass =
    tone === "positive"
      ? "border-demo/25 bg-demo/10 text-demo"
      : tone === "danger"
        ? "border-real/25 bg-real/10 text-real"
        : tone === "gold"
          ? "border-gold/25 bg-gold/10 text-gold"
          : "border-white/12 bg-white/[0.04] text-white";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-medium uppercase tracking-[0.22em]",
        compact ? "px-2.5 py-1 text-[10px]" : "px-3 py-1.5 text-[11px]",
        toneClass
      )}
    >
      {label}
    </span>
  );
}

export function ActionButton({
  children,
  variant = "primary",
  onClick,
  disabled = false,
  className
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const variants = {
    primary: "border-gold/30 bg-gold text-black hover:bg-[#ffd580]",
    secondary: "border-white/12 bg-white/[0.05] text-white hover:bg-white/[0.08]",
    ghost: "border-transparent bg-transparent text-white hover:bg-white/[0.05]",
    danger: "border-real/30 bg-real/10 text-real hover:bg-real/20"
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center rounded-2xl border px-4 py-2.5 text-sm font-medium transition duration-300 disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        className
      )}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  children
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium text-white">{label}</span>
        {hint ? <span className="text-xs uppercase tracking-[0.22em] text-muted">{hint}</span> : null}
      </div>
      {children}
    </label>
  );
}

export function StyledInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-12 w-full rounded-2xl border border-white/10 bg-black/20 px-4 text-sm text-white outline-none transition placeholder:text-muted focus:border-gold/35 focus:bg-white/[0.04]",
        props.className
      )}
    />
  );
}

export function StyledSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        "h-12 w-full rounded-2xl border border-white/10 bg-black/20 px-4 text-sm text-white outline-none transition focus:border-gold/35 focus:bg-white/[0.04]",
        props.className
      )}
    />
  );
}

export function Toggle({
  checked,
  onClick,
  tone = "gold"
}: {
  checked: boolean;
  onClick: () => void;
  tone?: "gold" | "danger";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative inline-flex h-7 w-14 items-center rounded-full border transition",
        checked
          ? tone === "danger"
            ? "border-real/40 bg-real/15"
            : "border-gold/40 bg-gold/15"
          : "border-white/10 bg-white/[0.06]"
      )}
    >
      <span
        className={cn(
          "inline-block h-5 w-5 rounded-full bg-white transition",
          checked ? "translate-x-8" : "translate-x-1"
        )}
      />
    </button>
  );
}

export function EmptyState({
  title,
  description,
  action
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="glass-panel flex min-h-52 flex-col items-center justify-center rounded-[28px] border-dashed px-6 py-10 text-center">
      <div className="max-w-md space-y-3">
        <h3 className="text-xl font-semibold text-white">{title}</h3>
        <p className="text-sm leading-6 text-muted">{description}</p>
        {action ? <div className="pt-2">{action}</div> : null}
      </div>
    </div>
  );
}
