import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Pill, riskTone } from "@/components/Bits";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useApplications,
  useEmployers,
  useJobListings,
  usePlacements,
  useWorkers,
} from "@/hooks/use-data";
import type { PlacementStatus } from "@/data/mock";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/agency/placements/")({
  head: () =>
    seo(
      "Placement tracking",
      "Track whether each placement is active, retained 30+ days or exited early.",
    ),
  component: Placements,
});

const LABEL: Record<PlacementStatus, string> = {
  applied: "Applied",
  on_hold: "On hold",
  accepted: "Accepted",
  rejected: "Rejected",
  active: "Active",
  retained_30: "Retained 30+ days",
  exited_early: "Exited early",
};

function Placements() {
  const { placements, updateStatus } = usePlacements();
  const { applications } = useApplications();
  const { getById: worker } = useWorkers();
  const { getById: job } = useJobListings();
  const { getById: emp } = useEmployers();
  const acceptedApplicationByWorker = new Map(
    applications
      .filter((application) => application.status === "accepted")
      .map((application) => [application.workerId, application]),
  );
  return (
    <AppShell>
      <PageHeader
        title="Placements"
        sub="Update status as workers pass 30 days or leave."
        action={
          <Button asChild size="lg">
            <Link to="/agency/placements/new">+ New placement</Link>
          </Button>
        }
      />
      <div className="rounded-lg border-2 border-foreground bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Worker / Job</TableHead>
              <TableHead className="hidden sm:table-cell">Date</TableHead>
              <TableHead className="hidden sm:table-cell">Risk</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {placements.map((p) => {
              const j = job(p.jobListingId);
              const application = acceptedApplicationByWorker.get(p.workerId);
              return (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="font-semibold">
                      {worker(p.workerId)?.name ??
                        application?.workerName ??
                        "Worker details unavailable"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {j?.title ?? application?.jobTitle}
                      {(j ? emp(j.employerId)?.name : application?.employerName) &&
                        ` · ${j ? emp(j.employerId)?.name : application?.employerName}`}
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{p.placementDate}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Pill tone={riskTone(p.riskFlag)}>{p.riskFlag}</Pill>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={p.status}
                      onValueChange={(v) => updateStatus(p.id, v as PlacementStatus)}
                    >
                      <SelectTrigger className="h-9 w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(LABEL) as PlacementStatus[]).map((s) => (
                          <SelectItem key={s} value={s}>
                            {LABEL[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </AppShell>
  );
}
