import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box, Pill, riskTone, sectorLabel } from "@/components/Bits";
import { computeRisk, npr, useEmployers, useJobListings, useNeighborhoods } from "@/hooks/use-data";
import { SECTORS, type Sector } from "@/data/mock";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/jobs")({
  head: () => seo("Jobs in Kathmandu", "Browse vetted hospitality, construction and retail jobs in Kathmandu."),
  component: Jobs,
});

function Jobs() {
  const [sector, setSector] = useState<Sector | "all">("all");
  const { jobListings } = useJobListings();
  const { getById: emp } = useEmployers();
  const { getById: hood } = useNeighborhoods();
  const list = jobListings.filter((j) => sector === "all" || j.sector === sector);

  return (
    <AppShell>
      <PageHeader title="Jobs in Kathmandu" sub="Monthly wages. 'Money left' is after rent, food and transport in that area." />
      <div className="mb-5 flex gap-2 overflow-x-auto">
        {(["all", ...SECTORS] as const).map((s) => (
          <button key={s} onClick={() => setSector(s)} className={cn("whitespace-nowrap rounded-md border-2 border-foreground px-4 py-2 text-sm font-bold", sector === s ? "bg-foreground text-background" : "bg-card")}>
            {s === "all" ? "All" : sectorLabel(s)}
          </button>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((j) => {
          const n = hood(j.neighborhoodId);
          const left = n ? j.wage - (n.avgRent + n.avgFoodCost + n.avgTransportCost) : 0;
          const risk = computeRisk(j.wage, n);
          return (
            <Box key={j.id}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-xl font-bold leading-tight">{j.title}</h2>
                  <p className="text-muted-foreground">{emp(j.employerId)?.name} · {n?.name}</p>
                </div>
                <Pill tone={j.vettedStatus === "vetted" ? "green" : "gray"}>{j.vettedStatus === "vetted" ? "✓ Vetted" : "Pending"}</Pill>
              </div>
              <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="font-display text-2xl">{npr(j.wage)}<span className="text-sm font-sans text-muted-foreground">/month</span></div>
                  <div className={cn("text-sm font-bold", riskTone(risk) === "red" ? "text-destructive" : riskTone(risk) === "green" ? "text-success" : "text-foreground")}>
                    Money left: {npr(left)}
                  </div>
                </div>
                <Pill tone="blue">{sectorLabel(j.sector)}</Pill>
              </div>
            </Box>
          );
        })}
        {!list.length && <p className="text-muted-foreground">No jobs in this sector right now.</p>}
      </div>
    </AppShell>
  );
}
