import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box, Pill } from "@/components/Bits";
import { Button } from "@/components/ui/button";
import {
  trainingFeeLabel,
  useSession,
  useTrainingPrograms,
  type TrainingApplicationStatus,
  type TrainingProgram,
} from "@/hooks/use-data";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/trainings")({
  head: () => seo("Training programs", "Browse and apply for worker skills training programs."),
  component: Trainings,
});

const statusLabel: Record<TrainingApplicationStatus, string> = {
  pending: "Applied",
  accepted: "Enrolled",
  rejected: "Not accepted",
};

const statusTone = {
  pending: "blue",
  accepted: "green",
  rejected: "red",
} as const;

function dateLabel(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-NP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function Trainings() {
  const { programs, applications, loading, error, apply } = useTrainingPrograms();
  const { session } = useSession();
  const [applyingId, setApplyingId] = useState<string | null>(null);

  const applyForTraining = async (program: TrainingProgram) => {
    setApplyingId(program.id);
    try {
      await apply(program.id);
      toast.success("Your training application has been submitted.");
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not apply for this training.");
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Training programs"
        sub="Build practical skills for work. Apply to a program to track your place and enrollment status."
      />
      {error && (
        <p role="alert" className="mb-4 font-semibold text-destructive">
          Could not load training programs: {error}
        </p>
      )}
      {loading ? (
        <Box>
          <p role="status">Loading training programs…</p>
        </Box>
      ) : error ? null : programs.length === 0 ? (
        <Box>
          <p>No training programs are available yet. Check back soon.</p>
        </Box>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {programs.map((program) => {
            const application = applications.find((item) => item.trainingId === program.id);
            const seatsLeft = Math.max(program.capacity - program.seatsFilled, 0);
            const isPast = program.startDate < new Date().toISOString().slice(0, 10);
            const place = program.deliveryMode === "online" ? "Online" : program.location;
            return (
              <li key={program.id}>
                <Box className="flex h-full flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-xl leading-tight">{program.title}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {program.instructorProvider}
                      </p>
                    </div>
                    {application && (
                      <Pill tone={statusTone[application.status]}>
                        {statusLabel[application.status]}
                      </Pill>
                    )}
                  </div>
                  {program.description && (
                    <p className="mt-3 whitespace-pre-line text-sm">{program.description}</p>
                  )}
                  <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t pt-3 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Duration</dt>
                      <dd className="font-semibold">{program.duration}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Location</dt>
                      <dd className="font-semibold">{place}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Starts</dt>
                      <dd className="font-semibold">{dateLabel(program.startDate)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Available seats</dt>
                      <dd className="font-semibold">
                        {seatsLeft} of {program.capacity}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Fee</dt>
                      <dd className="font-semibold">{trainingFeeLabel(program.fee)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Provider</dt>
                      <dd className="font-semibold">{program.instructorProvider}</dd>
                    </div>
                  </dl>
                  <div className="mt-auto pt-4">
                    {application ? (
                      <p className="rounded-md bg-muted px-3 py-2 text-sm">
                        {application.status === "pending"
                          ? "Your application is awaiting a decision."
                          : application.status === "accepted"
                            ? "You are enrolled in this program."
                            : "Your application was not accepted."}
                      </p>
                    ) : (
                      <Button
                        className="w-full"
                        disabled={!session || !seatsLeft || isPast || applyingId === program.id}
                        onClick={() => void applyForTraining(program)}
                      >
                        {applyingId === program.id
                          ? "Applying…"
                          : isPast
                            ? "Applications closed"
                            : !seatsLeft
                              ? "Fully enrolled"
                              : "Apply / enroll"}
                      </Button>
                    )}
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
