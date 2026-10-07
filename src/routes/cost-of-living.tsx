import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box } from "@/components/Bits";
import { monthlyCost, npr, useNeighborhoods } from "@/hooks/use-data";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cost-of-living")({
  head: () =>
    seo(
      "Cost of living calculator",
      "Compare monthly rent, food and transport costs across Kathmandu neighborhoods.",
    ),
  component: Cost,
});

function Cost() {
  const { neighborhoods } = useNeighborhoods();
  const [id, setId] = useState(neighborhoods[0]?.id ?? "");
  const selectedId = neighborhoods.some((x) => x.id === id) ? id : (neighborhoods[0]?.id ?? "");
  const n = neighborhoods.find((x) => x.id === selectedId);

  if (!n) {
    return (
      <AppShell>
        <PageHeader
          title="Cost of living"
          sub="Average monthly costs for one person. Pick an area."
        />
        <p>Neighborhood cost data is unavailable.</p>
      </AppShell>
    );
  }

  const rows = [
    ["Rent (shared room)", n.avgRent],
    ["Food", n.avgFoodCost],
    ["Transport", n.avgTransportCost],
  ] as const;
  return (
    <AppShell>
      <PageHeader
        title="Cost of living"
        sub="Average monthly costs for one person. Pick an area."
      />
      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {neighborhoods.map((x) => (
          <button
            key={x.id}
            onClick={() => setId(x.id)}
            className={cn(
              "rounded-md border-2 border-foreground px-3 py-3 text-left font-bold",
              selectedId === x.id ? "bg-primary text-primary-foreground" : "bg-card",
            )}
          >
            {x.name}
            <div className="text-sm font-normal opacity-80">{npr(monthlyCost(x))}</div>
          </button>
        ))}
      </div>
      <Box className="max-w-lg">
        <h2 className="font-display text-2xl">{n.name}</h2>
        <dl className="mt-4 divide-y">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between py-3 text-lg">
              <dt>{k}</dt>
              <dd className="font-bold">{npr(v)}</dd>
            </div>
          ))}
          <div className="flex justify-between py-3 text-xl">
            <dt className="font-bold">Total per month</dt>
            <dd className="font-display">{npr(monthlyCost(n))}</dd>
          </div>
        </dl>
      </Box>
    </AppShell>
  );
}
