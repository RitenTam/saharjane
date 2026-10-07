import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box, Pill } from "@/components/Bits";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useTrainingPrograms,
  trainingFeeLabel,
  type TrainingApplication,
  type TrainingApplicationStatus,
  type TrainingProgram,
} from "@/hooks/use-data";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/agency/trainings")({
  head: () =>
    seo("Manage training programs", "Create training programs and review worker applications."),
  component: AgencyTrainings,
});

type TrainingDraft = Omit<TrainingProgram, "id" | "ownerAgencyId" | "seatsFilled"> & {
  id?: string;
};

const blankDraft = (): TrainingDraft => {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return {
    title: "",
    description: "",
    duration: "",
    deliveryMode: "in_person",
    location: "",
    instructorProvider: "",
    startDate: date.toISOString().slice(0, 10),
    capacity: 10,
    fee: 0,
  };
};

const dateLabel = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-NP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

function AgencyTrainings() {
  const {
    programs,
    applications,
    loading,
    error,
    create,
    update,
    remove,
    updateApplicationStatus,
  } = useTrainingPrograms();
  const [draft, setDraft] = useState<TrainingDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyApplication, setBusyApplication] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    if (
      !draft.title.trim() ||
      !draft.duration.trim() ||
      !draft.instructorProvider.trim() ||
      (draft.deliveryMode === "in_person" && !draft.location.trim()) ||
      !Number.isInteger(draft.capacity) ||
      draft.capacity < 1 ||
      !Number.isFinite(draft.fee) ||
      draft.fee < 0
    ) {
      toast.error("Complete all required details and use a valid capacity and fee.");
      return;
    }

    setSaving(true);
    try {
      const normalized = {
        ...draft,
        location: draft.deliveryMode === "online" ? "" : draft.location.trim(),
      };
      if (draft.id) {
        const existing = programs.find((program) => program.id === draft.id);
        if (!existing) throw new Error("This training program is no longer available.");
        await update({
          ...normalized,
          id: draft.id,
          ownerAgencyId: existing.ownerAgencyId,
          seatsFilled: existing.seatsFilled,
        });
      } else {
        const { id: _id, ...newProgram } = normalized;
        await create(newProgram);
      }
      toast.success("Training program saved.");
      setDraft(null);
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "Could not save the training program.",
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteProgram = async (program: TrainingProgram) => {
    if (!window.confirm(`Remove "${program.title}" and its applications?`)) return;
    setRemovingId(program.id);
    try {
      await remove(program.id);
      toast.success("Training program removed.");
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "Could not remove the training program.",
      );
    } finally {
      setRemovingId(null);
    }
  };

  const reviewApplication = async (
    application: TrainingApplication,
    status: TrainingApplicationStatus,
  ) => {
    setBusyApplication(application.id);
    try {
      await updateApplicationStatus(application.id, status);
      toast.success(status === "accepted" ? "Worker accepted." : "Application rejected.");
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not update the application.");
    } finally {
      setBusyApplication(null);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Training programs"
        sub={`${programs.length} programs managed by your agency`}
        action={
          <Button size="lg" onClick={() => setDraft(blankDraft())}>
            + New program
          </Button>
        }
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
          <p>You have not created any training programs yet.</p>
        </Box>
      ) : (
        <ul className="space-y-4">
          {programs.map((program) => {
            const programApplications = applications.filter(
              (application) => application.trainingId === program.id,
            );
            const seatsLeft = Math.max(program.capacity - program.seatsFilled, 0);
            return (
              <li key={program.id}>
                <Box>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h2 className="font-display text-xl">{program.title}</h2>
                      <p className="text-sm text-muted-foreground">
                        {program.duration} ·{" "}
                        {program.deliveryMode === "online" ? "Online" : program.location} · Starts{" "}
                        {dateLabel(program.startDate)}
                      </p>
                      <p className="mt-1 text-sm">
                        {program.instructorProvider} · {trainingFeeLabel(program.fee)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button variant="outline" onClick={() => setDraft({ ...program })}>
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        disabled={removingId === program.id}
                        onClick={() => void deleteProgram(program)}
                      >
                        {removingId === program.id ? "Removing…" : "Remove"}
                      </Button>
                    </div>
                  </div>
                  {program.description && (
                    <p className="mt-3 whitespace-pre-line text-sm">{program.description}</p>
                  )}
                  <p className="mt-3 text-sm font-semibold">
                    {program.seatsFilled} enrolled · {seatsLeft} seats available ·{" "}
                    {programApplications.length} applications
                  </p>
                  <details className="mt-4 border-t pt-3">
                    <summary className="cursor-pointer font-bold">
                      View applicants ({programApplications.length})
                    </summary>
                    {programApplications.length === 0 ? (
                      <p className="py-3 text-sm text-muted-foreground">
                        No workers have applied yet.
                      </p>
                    ) : (
                      <ul className="mt-2 divide-y">
                        {programApplications.map((application) => (
                          <li
                            key={application.id}
                            className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div>
                              <p className="font-semibold">{application.workerName}</p>
                              <p className="text-sm text-muted-foreground">
                                {[application.workerPhone, application.workerEmail]
                                  .filter(Boolean)
                                  .join(" · ") || "No contact details"}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Applied {dateLabel(application.createdAt.slice(0, 10))}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Pill
                                tone={
                                  application.status === "accepted"
                                    ? "green"
                                    : application.status === "rejected"
                                      ? "red"
                                      : "blue"
                                }
                              >
                                {application.status}
                              </Pill>
                              {application.status === "pending" && (
                                <>
                                  <Button
                                    size="sm"
                                    disabled={busyApplication === application.id || !seatsLeft}
                                    onClick={() => void reviewApplication(application, "accepted")}
                                  >
                                    Accept
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={busyApplication === application.id}
                                    onClick={() => void reviewApplication(application, "rejected")}
                                  >
                                    Reject
                                  </Button>
                                </>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </details>
                </Box>
              </li>
            );
          })}
        </ul>
      )}
      <Dialog open={!!draft} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {draft?.id ? "Edit training program" : "New training program"}
            </DialogTitle>
          </DialogHeader>
          {draft && (
            <form onSubmit={(event) => void save(event)} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="training-title">Training title</Label>
                <Input
                  id="training-title"
                  required
                  maxLength={150}
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="training-description">Description</Label>
                <Textarea
                  id="training-description"
                  rows={4}
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="training-duration">Duration</Label>
                  <Input
                    id="training-duration"
                    required
                    placeholder="e.g. 2 weeks"
                    value={draft.duration}
                    onChange={(event) => setDraft({ ...draft, duration: event.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="training-provider">Instructor / provider</Label>
                  <Input
                    id="training-provider"
                    required
                    value={draft.instructorProvider}
                    onChange={(event) =>
                      setDraft({ ...draft, instructorProvider: event.target.value })
                    }
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="training-mode">Location type</Label>
                <select
                  id="training-mode"
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={draft.deliveryMode}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      deliveryMode: event.target.value as TrainingProgram["deliveryMode"],
                    })
                  }
                >
                  <option value="in_person">In person</option>
                  <option value="online">Online</option>
                </select>
              </div>
              {draft.deliveryMode === "in_person" && (
                <div className="space-y-1.5">
                  <Label htmlFor="training-location">Location</Label>
                  <Input
                    id="training-location"
                    required
                    value={draft.location}
                    onChange={(event) => setDraft({ ...draft, location: event.target.value })}
                  />
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="training-start">Start date</Label>
                  <Input
                    id="training-start"
                    type="date"
                    required
                    min={new Date().toISOString().slice(0, 10)}
                    value={draft.startDate}
                    onChange={(event) => setDraft({ ...draft, startDate: event.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="training-capacity">Capacity</Label>
                  <Input
                    id="training-capacity"
                    type="number"
                    required
                    min={1}
                    step={1}
                    value={draft.capacity}
                    onChange={(event) =>
                      setDraft({ ...draft, capacity: Number(event.target.value) })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="training-fee">Fee (Rs)</Label>
                  <Input
                    id="training-fee"
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={draft.fee}
                    onChange={(event) => setDraft({ ...draft, fee: Number(event.target.value) })}
                  />
                </div>
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={saving}>
                {saving ? "Saving…" : "Save program"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
