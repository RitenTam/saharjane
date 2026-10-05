import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box } from "@/components/Bits";
import { Button } from "@/components/ui/button";
import { usePlacements, useWorkers } from "@/hooks/use-data";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/agency/")({
  head: () => seo("Agency dashboard", "Retention at a glance for your agency's Kathmandu placements."),
  component: Dashboard,
});

function Dashboard() {
  const { placements } = usePlacements();
  const { workers } = useWorkers();
  const retained = placements.filter((p) => p.status === "retained_30").length;
  const exited = placements.filter((p) => p.status === "exited_early").length;
  const active = placements.filter((p) => p.status === "active").length;
  const decided = retained + exited;
  const rate = decided ? Math.round((retained / decided) * 100) : 0;
  const total = placements.length || 1;
  const highRisk = placements.filter((p) => p.riskFlag === "high" && p.status !== "exited_early").length;

  const stats = [
    ["Retention rate", `${rate}%`, "retained 30+ days of decided"],
    ["Placements", placements.length, "all time"],
    ["Active (<30d)", active, "watch closely"],
    ["Applicants", workers.filter((w) => w.pipelineStatus === "applied").length, "waiting to place"],
  ] as const;

  return (
    <AppShell>
      <PageHeader title="Dashboard" sub="Kathmandu placements" action={<Button asChild size="lg"><Link to="/agency/placements/new">+ New placement</Link></Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([k, v, s], i) => (
          <div key={k} className={i === 0 ? "rounded-lg border-2 border-foreground bg-primary p-4 text-primary-foreground" : "rounded-lg border-2 border-foreground bg-card p-4"}>
            <div className="text-sm font-bold uppercase tracking-wide opacity-80">{k}</div>
            <div className="font-display text-4xl">{v}</div>
            <div className="text-sm opacity-80">{s}</div>
          </div>
        ))}
      </div>
      <Box className="mt-4">
        <h2 className="font-bold">Placement outcomes</h2>
        <div className="mt-3 flex h-10 overflow-hidden rounded-md border-2 border-foreground" role="img" aria-label={`${retained} retained, ${active} active, ${exited} exited`}>
          <div className="bg-success" style={{ width: `${(retained / total) * 100}%` }} />
          <div className="bg-warning" style={{ width: `${(active / total) * 100}%` }} />
          <div className="bg-destructive" style={{ width: `${(exited / total) * 100}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-sm font-semibold">
          <span><i className="mr-1 inline-block h-3 w-3 bg-success" />Retained 30+ ({retained})</span>
          <span><i className="mr-1 inline-block h-3 w-3 bg-warning" />Active ({active})</span>
          <span><i className="mr-1 inline-block h-3 w-3 bg-destructive" />Exited early ({exited})</span>
        </div>
        {highRisk > 0 && <p className="mt-3 font-bold text-destructive">⚠ {highRisk} current placement(s) flagged high risk.</p>}
      </Box>
      <div className="mt-4 rounded-lg bg-secondary p-5 text-secondary-foreground">
        <h2 className="font-display text-xl">Pay only for placements that stay</h2>
        <p className="mt-1 opacity-90">Sahar Jaane charges agencies per placement retained 30+ days, or a flat monthly subscription for high-volume agencies. Better matches mean fewer early exits — and lower costs for you.</p>
      </div>
    </AppShell>
  );
}
