import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box, Pill, type Tone } from "@/components/Bits";
import { STATUS_LABEL, npr, useEmployers, useJobListings, useMyApplications, useNeighborhoods } from "@/hooks/use-data";
import type { PlacementStatus } from "@/data/mock";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/applications")({
  head: () => seo("My applications", "Track the status of every job you have applied for on Sahar Jaane."),
  component: Applications,
});

export const statusTone: Record<PlacementStatus, Tone> = {
  applied: "blue",
  on_hold: "amber",
  accepted: "green",
  rejected: "red",
  active: "green",
  retained_30: "green",
  exited_early: "gray",
};

function Applications() {
  const apps = useMyApplications();
  const jobs = useJobListings();
  const employers = useEmployers();
  const hoods = useNeighborhoods();

  return (
    <AppShell>
      <PageHeader title="My applications" sub="See where each of your job applications stands." />
      {apps.length === 0 ? (
        <Box>
          <p>You haven't applied for any jobs yet.</p>
          <Link to="/jobs" className="mt-2 inline-block font-bold underline">Browse jobs</Link>
        </Box>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {apps.map((p) => {
            const j = jobs.getById(p.jobListingId);
            return (
              <li key={p.id}>
                <Box className="h-full">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-xl leading-tight">{j?.title ?? "Job removed"}</h2>
                      <p className="text-muted-foreground">
                        {(j && employers.getById(j.employerId)?.name) ?? "—"} · {(j && hoods.getById(j.neighborhoodId)?.name) ?? "—"}
                      </p>
                    </div>
                    <Pill tone={statusTone[p.status]}>{STATUS_LABEL[p.status]}</Pill>
                  </div>
                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="font-display text-2xl">{j ? npr(j.wage) : "—"}<span className="text-sm text-muted-foreground"> /month</span></span>
                    <span className="text-sm text-muted-foreground">Applied {p.placementDate}</span>
                  </div>
                </Box>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}
