import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box, Pill, type Tone } from "@/components/Bits";
import { APPLICATION_STATUS_LABEL, npr, useApplications, type ApplicationStatus } from "@/hooks/use-data";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/applications")({
  head: () => seo("My applications", "Track the status of every job you have applied for on Sahar Jaane."),
  component: Applications,
});

const statusTone: Record<ApplicationStatus, Tone> = {
  pending: "blue",
  on_hold: "amber",
  accepted: "green",
  rejected: "red",
};

function Applications() {
  const { applications, loading, error } = useApplications();

  return (
    <AppShell>
      <PageHeader title="My applications" sub="See where each of your job applications stands." />
      {error && <p role="alert" className="mb-4 font-semibold text-destructive">Could not load your applications: {error}</p>}
      {loading ? (
        <Box><p role="status">Loading your applications…</p></Box>
      ) : applications.length === 0 ? (
        <Box>
          <p>You haven't applied for any jobs yet.</p>
          <Link to="/jobs" className="mt-2 inline-block font-bold underline">Browse jobs</Link>
        </Box>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {applications.map((application) => {
            return (
              <li key={application.id}>
                <Box className="h-full">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-xl leading-tight">{application.jobTitle}</h2>
                      <p className="text-muted-foreground">
                        {application.employerName || "Employer unavailable"} · {application.jobLocation || "Location unavailable"}
                      </p>
                    </div>
                    <Pill tone={statusTone[application.status]}>{APPLICATION_STATUS_LABEL[application.status]}</Pill>
                  </div>
                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="font-display text-2xl">{application.wage === null ? "—" : npr(application.wage)}<span className="text-sm text-muted-foreground"> /month</span></span>
                    <span className="text-sm text-muted-foreground">Applied {new Date(application.createdAt).toLocaleDateString()}</span>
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
