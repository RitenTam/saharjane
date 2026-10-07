import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box } from "@/components/Bits";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { monthlyCost, npr, useNeighborhoods } from "@/hooks/use-data";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/budget")({
  head: () =>
    seo(
      "Realistic budget simulator",
      "Enter a wage and an area to see if the money is enough to live in Kathmandu.",
    ),
  component: Budget,
});

function Budget() {
  const { neighborhoods } = useNeighborhoods();
  const [wage, setWage] = useState("18000");
  const [id, setId] = useState(neighborhoods[0]?.id ?? "");
  const selectedId = neighborhoods.some((x) => x.id === id) ? id : (neighborhoods[0]?.id ?? "");
  const n = neighborhoods.find((x) => x.id === selectedId);

  if (!n) {
    return (
      <AppShell>
        <PageHeader title="Budget simulator" sub="Will this wage be enough? Check before you go." />
        <p>Neighborhood cost data is unavailable.</p>
      </AppShell>
    );
  }

  const w = Number(wage) || 0;
  const left = w - monthlyCost(n);
  const ok = left >= 0;
  const lines = [
    ["Wage", w, false],
    ["Rent", -n.avgRent, true],
    ["Food", -n.avgFoodCost, true],
    ["Transport", -n.avgTransportCost, true],
  ] as const;

  return (
    <AppShell>
      <PageHeader title="Budget simulator" sub="Will this wage be enough? Check before you go." />
      <div className="grid gap-4 md:grid-cols-2">
        <Box className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="wage">Monthly wage (Rs)</Label>
            <Input
              id="wage"
              inputMode="numeric"
              value={wage}
              onChange={(e) => setWage(e.target.value.replace(/\D/g, ""))}
              className="h-14 text-2xl font-bold"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Where will you live?</Label>
            <Select value={selectedId} onValueChange={setId}>
              <SelectTrigger className="h-14 text-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {neighborhoods.map((x) => (
                  <SelectItem key={x.id} value={x.id}>
                    {x.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Box>
        <div
          className={cn(
            "rounded-lg border-2 border-foreground p-5",
            ok
              ? "bg-success text-success-foreground"
              : "bg-destructive text-destructive-foreground",
          )}
        >
          <p className="text-sm font-bold uppercase tracking-widest">
            {ok ? "✓ Enough to live" : "✕ Not enough"}
          </p>
          <p className="mt-1 font-display text-4xl">{npr(left)}</p>
          <p className="opacity-90">
            {ok
              ? "left each month to save or send home"
              : "short each month — look for a higher wage or cheaper area"}
          </p>
          <dl className="mt-5 space-y-2 border-t border-current/30 pt-4">
            {lines.map(([k, v, neg]) => (
              <div key={k} className="flex justify-between text-lg">
                <dt>{k}</dt>
                <dd className="font-bold">
                  {neg ? "− " : ""}
                  {npr(Math.abs(v))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </AppShell>
  );
}
