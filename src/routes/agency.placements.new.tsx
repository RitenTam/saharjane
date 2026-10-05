import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box } from "@/components/Bits";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { computeRisk, monthlyCost, npr, useEmployers, useJobListings, useNeighborhoods, usePlacements, useWorkers } from "@/hooks/use-data";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/agency/placements/new")({
  head: () => seo("New placement", "Match a worker to a job and check retention risk before confirming."),
  component: NewPlacement,
});

const RISK_COPY = {
  low: ["Low risk", "Wage comfortably covers living costs in this area.", "bg-success text-success-foreground"],
  medium: ["Medium risk", "Little left after costs. Discuss shared housing or a nearer area.", "bg-warning text-warning-foreground"],
  high: ["High risk", "Wage barely covers — or doesn't cover — living costs. Early exit likely.", "bg-destructive text-destructive-foreground"],
} as const;

function NewPlacement() {
  const { workers } = useWorkers();
  const { jobListings, getById: job } = useJobListings();
  const { getById: emp } = useEmployers();
  const { getById: hood } = useNeighborhoods();
  const { create } = usePlacements();
  const navigate = useNavigate();
  const available = workers.filter((w) => w.pipelineStatus === "applied" || w.pipelineStatus === "exited");
  const [workerId, setWorkerId] = useState("");
  const [jobId, setJobId] = useState("");
  const j = job(jobId);
  const n = j ? hood(j.neighborhoodId) : undefined;
  const risk = j ? computeRisk(j.wage, n) : null;

  const confirm = () => {
    if (!workerId || !j || !risk) return;
    create({ workerId, jobListingId: j.id, status: "active", placementDate: new Date().toISOString().slice(0, 10), riskFlag: risk });
    toast.success("Placement confirmed");
    navigate({ to: "/agency/placements" });
  };

  return (
    <AppShell>
      <PageHeader title="New placement" sub="Pick a worker and a job. Check the risk before confirming." />
      <div className="grid gap-4 md:grid-cols-2">
        <Box className="space-y-4">
          <div className="space-y-1.5"><Label>1. Worker</Label>
            <Select value={workerId} onValueChange={setWorkerId}>
              <SelectTrigger className="h-12"><SelectValue placeholder="Choose a worker" /></SelectTrigger>
              <SelectContent>{available.map((w) => <SelectItem key={w.id} value={w.id}>{w.name} ({w.pipelineStatus})</SelectItem>)}</SelectContent>
            </Select>
            {!available.length && <p className="text-sm text-muted-foreground">No applicants available.</p>}
          </div>
          <div className="space-y-1.5"><Label>2. Job listing</Label>
            <Select value={jobId} onValueChange={setJobId}>
              <SelectTrigger className="h-12"><SelectValue placeholder="Choose a job" /></SelectTrigger>
              <SelectContent>{jobListings.map((x) => <SelectItem key={x.id} value={x.id}>{x.title} — {emp(x.employerId)?.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </Box>
        <div>
          {j && n && risk ? (
            <div className={cn("rounded-lg border-2 border-foreground p-5", RISK_COPY[risk][2])}>
              <p className="text-sm font-bold uppercase tracking-widest">Retention risk</p>
              <p className="font-display text-3xl">{RISK_COPY[risk][0]}</p>
              <p className="mt-1">{RISK_COPY[risk][1]}</p>
              <dl className="mt-4 space-y-1 border-t border-current/30 pt-3">
                <div className="flex justify-between"><dt>Wage</dt><dd className="font-bold">{npr(j.wage)}</dd></div>
                <div className="flex justify-between"><dt>Cost of living in {n.name}</dt><dd className="font-bold">− {npr(monthlyCost(n))}</dd></div>
                <div className="flex justify-between text-lg"><dt>Left per month</dt><dd className="font-bold">{npr(j.wage - monthlyCost(n))}</dd></div>
              </dl>
            </div>
          ) : (
            <div className="grid h-full min-h-40 place-items-center rounded-lg border-2 border-dashed border-foreground p-5 text-center text-muted-foreground">Choose a job to see the risk check.</div>
          )}
          <Button size="lg" className="mt-4 h-12 w-full text-base" disabled={!workerId || !j} onClick={confirm}>Confirm placement</Button>
        </div>
      </div>
    </AppShell>
  );
}
