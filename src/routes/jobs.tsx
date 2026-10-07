import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box, Pill, riskTone, sectorLabel } from "@/components/Bits";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { computeRisk, npr, useApplications, useEmployers, useJobListings, useNeighborhoods, useSession } from "@/hooks/use-data";
import { SECTORS, type JobListing, type Sector } from "@/data/mock";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/jobs")({
  head: () => seo("Jobs in Kathmandu", "Browse vetted hospitality, construction and retail jobs in Kathmandu."),
  component: Jobs,
});

const leftClass = (risk: string) =>
  cn("text-sm font-bold", riskTone(risk) === "red" ? "text-destructive" : riskTone(risk) === "green" ? "text-success" : "text-foreground");

function Jobs() {
  const [sector, setSector] = useState<Sector | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const { jobListings, loading: jobsLoading, error: jobsError, getById: job } = useJobListings();
  const { getById: emp } = useEmployers();
  const { getById: hood } = useNeighborhoods();
  const { applications, loading: applicationsLoading, apply } = useApplications();
  const list = jobListings.filter((j) => sector === "all" || j.sector === sector);
  const open = openId ? job(openId) : undefined;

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
            <button key={j.id} type="button" onClick={() => setOpenId(j.id)} className="text-left" aria-label={`View ${j.title}`}>
              <Box className="h-full transition-transform hover:-translate-y-0.5">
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
                    <div className={leftClass(risk)}>Money left: {npr(left)}</div>
                  </div>
                  <Pill tone="blue">{sectorLabel(j.sector)}</Pill>
                </div>
              </Box>
            </button>
          );
        })}
        {!list.length && <p className="text-muted-foreground">No jobs in this sector right now.</p>}
      </div>
      {jobsLoading && <p role="status" className="mt-4 text-muted-foreground">Loading jobs…</p>}
      {jobsError && <p role="alert" className="mt-4 font-semibold text-destructive">Could not load jobs from Supabase: {jobsError}</p>}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        {open && (
          <JobDetail
            job={open}
            applied={applications.some((application) => application.jobId === open.id)}
            applicationsLoading={applicationsLoading}
            apply={() => apply(open.id)}
          />
        )}
      </Dialog>
    </AppShell>
  );
}

function JobDetail({
  job: j,
  applied,
  applicationsLoading,
  apply,
}: {
  job: JobListing;
  applied: boolean;
  applicationsLoading: boolean;
  apply: () => Promise<void>;
}) {
  const [applying, setApplying] = useState(false);
  const { getById: emp } = useEmployers();
  const { getById: hood } = useNeighborhoods();
  const { session } = useSession();
  const n = hood(j.neighborhoodId);
  const risk = computeRisk(j.wage, n);
  const left = n ? j.wage - (n.avgRent + n.avgFoodCost + n.avgTransportCost) : 0;

  const onApply = async () => {
    if (!session || applied || applying) return;
    setApplying(true);
    try {
      await apply();
      toast.success("Application submitted — the agency will contact you");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit your application.");
    } finally {
      setApplying(false);
    }
  };

  const rows = n
    ? [["Rent", n.avgRent], ["Food", n.avgFoodCost], ["Transport", n.avgTransportCost]] as const
    : [];

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto border-2 border-foreground">
      <DialogHeader className="text-left">
        <div className="flex flex-wrap gap-2">
          <Pill tone={j.vettedStatus === "vetted" ? "green" : "gray"}>{j.vettedStatus === "vetted" ? "✓ Vetted" : "Pending"}</Pill>
          <Pill tone="blue">{sectorLabel(j.sector)}</Pill>
        </div>
        <DialogTitle className="pt-2 text-2xl font-bold leading-tight">{j.title}</DialogTitle>
        <DialogDescription className="text-base">{emp(j.employerId)?.name} · {n?.name}</DialogDescription>
      </DialogHeader>

      {j.description && <p>{j.description}</p>}

      <div className="rounded-lg border-2 border-foreground bg-card p-4">
        <div className="flex items-baseline justify-between">
          <span className="font-bold">Wage</span>
          <span className="font-display text-2xl">{npr(j.wage)}<span className="text-sm font-sans text-muted-foreground">/month</span></span>
        </div>
        <dl className="mt-3 space-y-1 border-t pt-3 text-muted-foreground">
          {rows.map(([label, v]) => (
            <div key={label} className="flex justify-between"><dt>− {label} in {n?.name}</dt><dd>{npr(v)}</dd></div>
          ))}
        </dl>
        <div className={cn("mt-3 flex justify-between border-t pt-3", leftClass(risk), "text-base")}>
          <span>Money left</span><span>{npr(left)}</span>
        </div>
      </div>

      <div>
        <label htmlFor="id-upload" className="text-sm font-bold">Upload ID (optional)</label>
        <input id="id-upload" type="file" disabled={applied} className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border-2 file:border-foreground file:bg-card file:px-3 file:py-1.5 file:font-bold" />
      </div>

      {applied ? (
        <div>
          <Button size="lg" className="w-full" disabled>Applied</Button>
          <p className="mt-2 text-sm text-muted-foreground">Application submitted — the agency will contact you.</p>
        </div>
      ) : (
        <Button size="lg" className="w-full" onClick={() => void onApply()} disabled={!session || applicationsLoading || applying}>
          {applying ? "Submitting…" : session ? "Apply" : "Log in to apply"}
        </Button>
      )}
    </DialogContent>
  );
}
