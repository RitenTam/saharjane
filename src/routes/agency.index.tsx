import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box, Pill } from "@/components/Bits";
import { Button } from "@/components/ui/button";
import { APPLICATION_STATUS_LABEL, useApplications, usePlacements, type ApplicationStatus } from "@/hooks/use-data";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/agency/")({
  head: () => seo("Agency dashboard", "Retention at a glance for your agency's Kathmandu placements."),
  component: Dashboard,
});

function Dashboard() {
  const { placements } = usePlacements();
  const { applications, loading: applicationsLoading, error: applicationsError, updateStatus } = useApplications();
  const [updatingId, setUpdatingId] = useState<string | null>(null);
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
    ["Applicants", applications.filter((application) => application.status === "pending").length, "waiting for a decision"],
  ] as const;

  const decide = async (applicationId: string, status: ApplicationStatus) => {
    setUpdatingId(applicationId);
    try {
      await updateStatus(applicationId, status);
      toast.success(`Application ${APPLICATION_STATUS_LABEL[status].toLowerCase()}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the application.");
    } finally {
      setUpdatingId(null);
    }
  };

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
      <section className="mt-6">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">Job applications</h2>
            <p className="text-sm text-muted-foreground">Applications submitted to jobs owned by your agency.</p>
          </div>
        </div>
        {applicationsError && (
          <p role="alert" className="mb-3 font-semibold text-destructive">Could not load applications: {applicationsError}</p>
        )}
        {applicationsLoading ? (
          <Box><p role="status">Loading applications…</p></Box>
        ) : applications.length === 0 ? (
          <Box><p>No applications have been submitted for your jobs yet.</p></Box>
        ) : (
          <ul className="grid gap-3">
            {applications.map((application) => (
              <li key={application.id}>
                <Box>
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-xl">{application.workerName}</h3>
                        <Pill tone={application.status === "accepted" ? "green" : application.status === "rejected" ? "red" : application.status === "on_hold" ? "amber" : "blue"}>
                          {APPLICATION_STATUS_LABEL[application.status]}
                        </Pill>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {[application.workerPhone, application.workerEmail].filter(Boolean).join(" · ") || "Worker contact unavailable"}
                      </p>
                      <p className="mt-3 font-semibold">{application.jobTitle}</p>
                      <p className="text-sm text-muted-foreground">
                        {[application.employerName, application.jobLocation].filter(Boolean).join(" · ") || "Job details unavailable"}
                        {application.wage !== null && ` · Rs ${Math.round(application.wage).toLocaleString("en-IN")}/month`}
                      </p>
                      <p className="mt-2 text-sm text-muted-foreground">Applied {new Date(application.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {([
                        ["accepted", "Accept"],
                        ["rejected", "Reject"],
                        ["on_hold", "Put on Hold"],
                      ] as const).map(([status, label]) => (
                        <Button
                          key={status}
                          size="sm"
                          variant={application.status === status ? "default" : "outline"}
                          disabled={updatingId === application.id || application.status === status}
                          onClick={() => void decide(application.id, status)}
                        >
                          {updatingId === application.id ? "Saving…" : label}
                        </Button>
                      ))}
                    </div>
                  </div>
                </Box>
              </li>
            ))}
          </ul>
        )}
      </section>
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
