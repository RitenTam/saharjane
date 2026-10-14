import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box } from "@/components/Bits";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  computeRisk,
  monthlyCost,
  npr,
  useApplications,
  useEmployers,
  useJobListings,
  useNeighborhoods,
  usePlacements,
  useWorkers,
} from "@/hooks/use-data";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/agency/placements/new")({
  head: () =>
    seo("New placement", "Match a worker to a job and check retention risk before confirming."),
  component: NewPlacement,
});

const RISK_COPY = {
  low: [
    "Low risk",
    "Wage comfortably covers living costs in this area.",
    "bg-success text-success-foreground",
  ],
  medium: [
    "Medium risk",
    "Little left after costs. Discuss shared housing or a nearer area.",
    "bg-warning text-warning-foreground",
  ],
  high: [
    "High risk",
    "Wage barely covers — or doesn't cover — living costs. Early exit likely.",
    "bg-destructive text-destructive-foreground",
  ],
} as const;

function NewPlacement() {
  const { workers } = useWorkers();
  const {
    applications,
    loading: applicationsLoading,
    error: applicationsError,
  } = useApplications();
  const { jobListings, getById: job } = useJobListings();
  const { getById: emp } = useEmployers();
  const { getById: hood } = useNeighborhoods();
  const { create } = usePlacements();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const available = new Map(
    workers
      .filter((w) => w.pipelineStatus === "applied" || w.pipelineStatus === "exited")
      .map((worker) => [
        worker.id,
        { id: worker.id, name: worker.name, status: worker.pipelineStatus ?? "applied" },
      ]),
  );
  for (const application of applications) {
    if (application.status === "accepted") {
      const worker = workers.find((candidate) => candidate.id === application.workerId);
      if (worker?.pipelineStatus === "placed" || worker?.pipelineStatus === "active") continue;
      available.set(application.workerId, {
        id: application.workerId,
        name: application.workerName,
        status: "accepted",
      });
    }
  }
  const [workerId, setWorkerId] = useState("");
  const [jobId, setJobId] = useState("");
  const selectedWorker = workers.find((worker) => worker.id === workerId);
  const j = job(jobId);
  const workerNeighborhood = selectedWorker?.neighborhoodId
    ? hood(selectedWorker.neighborhoodId)
    : undefined;
  const risk = j && workerId ? computeRisk(j.wage, workerNeighborhood) : null;

  const confirm = async () => {
    if (!workerId || !j || !risk) return;
    setSaving(true);
    try {
      await create({
        workerId,
        jobListingId: j.id,
        status: "active",
        placementDate: new Date().toISOString().slice(0, 10),
        riskFlag: risk,
      });
      toast.success("Placement confirmed");
      navigate({ to: "/agency/placements" });
    } catch (error) {
      console.error("Failed to create placement", error);
      const message =
        error instanceof Error
          ? error.message
          : typeof error === "object" &&
              error !== null &&
              "message" in error &&
              typeof error.message === "string"
            ? error.message
            : "Could not confirm placement.";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="New placement"
        sub="Pick a worker and a job. Check the risk before confirming."
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Box className="space-y-4">
          <div className="space-y-1.5">
            <Label>1. Worker</Label>
            <Select value={workerId} onValueChange={setWorkerId}>
              <SelectTrigger className="h-12">
                <SelectValue placeholder="Choose a worker" />
              </SelectTrigger>
              <SelectContent>
                {[...available.values()].map((worker) => (
                  <SelectItem key={worker.id} value={worker.id}>
                    {worker.name} ({worker.status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {applicationsError && (
              <p role="alert" className="text-sm text-destructive">
                Could not load accepted applicants: {applicationsError}
              </p>
            )}
            {applicationsLoading ? (
              <p role="status" className="text-sm text-muted-foreground">
                Loading applicants…
              </p>
            ) : !available.size ? (
              <p className="text-sm text-muted-foreground">No applicants available.</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label>2. Job listing</Label>
            <Select value={jobId} onValueChange={setJobId}>
              <SelectTrigger className="h-12">
                <SelectValue placeholder="Choose a job" />
              </SelectTrigger>
              <SelectContent>
                {jobListings.map((x) => (
                  <SelectItem key={x.id} value={x.id}>
                    {x.title} — {emp(x.employerId)?.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Box>
        <div>
          {j && workerId && risk ? (
            <div className={cn("rounded-lg border-2 border-foreground p-5", RISK_COPY[risk][2])}>
              <p className="text-sm font-bold uppercase tracking-widest">Retention risk</p>
              <p className="font-display text-3xl">{RISK_COPY[risk][0]}</p>
              <p className="mt-1">
                {workerNeighborhood
                  ? RISK_COPY[risk][1]
                  : "The worker's home neighborhood is unavailable; risk defaults to medium until it is added to their profile."}
              </p>
              <dl className="mt-4 space-y-1 border-t border-current/30 pt-3">
                <div className="flex justify-between">
                  <dt>Wage</dt>
                  <dd className="font-bold">{npr(j.wage)}</dd>
                </div>
                {workerNeighborhood && (
                  <>
                    <div className="flex justify-between">
                      <dt>
                        Cost of living near {selectedWorker?.name ?? "the worker"} (
                        {workerNeighborhood.name})
                      </dt>
                      <dd className="font-bold">− {npr(monthlyCost(workerNeighborhood))}</dd>
                    </div>
                    <div className="flex justify-between text-lg">
                      <dt>Left per month</dt>
                      <dd className="font-bold">{npr(j.wage - monthlyCost(workerNeighborhood))}</dd>
                    </div>
                  </>
                )}
              </dl>
            </div>
          ) : (
            <div className="grid h-full min-h-40 place-items-center rounded-lg border-2 border-dashed border-foreground p-5 text-center text-muted-foreground">
              Choose a worker and a job to see the risk check.
            </div>
          )}
          <Button
            size="lg"
            className="mt-4 h-12 w-full text-base"
            disabled={!workerId || !j || saving}
            onClick={confirm}
          >
            {saving ? "Saving…" : "Confirm placement"}
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
