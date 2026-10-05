import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const tones = {
  green: "bg-success text-success-foreground",
  amber: "bg-warning text-warning-foreground",
  red: "bg-destructive text-destructive-foreground",
  blue: "bg-secondary text-secondary-foreground",
  gray: "bg-muted text-foreground border border-border",
} as const;
export type Tone = keyof typeof tones;

export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={cn("inline-block rounded px-2 py-0.5 text-xs font-bold uppercase tracking-wide", tones[tone])}>{children}</span>;
}

export const riskTone = (r: string): Tone => (r === "low" ? "green" : r === "medium" ? "amber" : "red");
export const sectorLabel = (s: string) => (s[0] ?? "").toUpperCase() + s.slice(1);

export function Stars({ value }: { value: number }) {
  return (
    <span aria-label={`${value} of 5 stars`} className="text-warning">
      {"★★★★★".slice(0, Math.round(value))}
      <span className="text-border">{"★★★★★".slice(Math.round(value))}</span>
    </span>
  );
}

export function Box({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-lg border-2 border-foreground bg-card p-4", className)}>{children}</div>;
}
