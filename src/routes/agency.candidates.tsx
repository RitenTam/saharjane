import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Pill, type Tone } from "@/components/Bits";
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
import { useApplications, useWorkers } from "@/hooks/use-data";
import type { User } from "@/data/mock";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/agency/candidates")({
  head: () =>
    seo("Candidate pipeline", "Track migrant worker candidates from application to placement."),
  component: Candidates,
});

const STATUSES = ["applied", "placed", "active", "exited"] as const;
const tone: Record<string, Tone> = {
  applied: "gray",
  placed: "blue",
  active: "green",
  exited: "red",
};

function Candidates() {
  const { workers, updateStatus } = useWorkers();
  const { applications, loading, error } = useApplications();
  const [f, setF] = useState<string>("all");
  const [applicationStatuses, setApplicationStatuses] = useState<
    Record<string, (typeof STATUSES)[number]>
  >({});
  const applicants = new Map<string, User>();
  for (const worker of workers) applicants.set(worker.id, worker);
  for (const application of applications) {
    if (!applicants.has(application.workerId)) {
      applicants.set(application.workerId, {
        id: application.workerId,
        name: application.workerName,
        role: "worker",
        phone: application.workerPhone,
      });
    }
  }

  const candidates = [...applicants.values()];
  const statusFor = (worker: User) =>
    applicationStatuses[worker.id] ?? worker.pipelineStatus ?? "applied";
  const list = candidates.filter((worker) => f === "all" || statusFor(worker) === f);
  return (
    <AppShell>
      <PageHeader title="Candidates" sub={`${candidates.length} workers in pipeline`} />
      {error && (
        <p role="alert" className="mb-4 font-semibold text-destructive">
          Could not load job applicants: {error}
        </p>
      )}
      <div className="mb-4 flex gap-2 overflow-x-auto">
        {["all", ...STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setF(s)}
            className={cn(
              "whitespace-nowrap rounded-md border-2 border-foreground px-3 py-1.5 text-sm font-bold capitalize",
              f === s ? "bg-foreground text-background" : "bg-card",
            )}
          >
            {s}{" "}
            {s !== "all" && `(${candidates.filter((worker) => statusFor(worker) === s).length})`}
          </button>
        ))}
      </div>
      <div className="rounded-lg border-2 border-foreground bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="hidden sm:table-cell">From</TableHead>
              <TableHead className="hidden md:table-cell">Phone</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((w) => {
              const status = statusFor(w);
              const application = applications.find((record) => record.workerId === w.id);
              return (
                <TableRow key={w.id}>
                  <TableCell className="font-semibold">
                    {w.name}
                    {application && (
                      <p className="text-xs font-normal text-muted-foreground">
                        Applied for {application.jobTitle}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{w.district}</TableCell>
                  <TableCell className="hidden md:table-cell">{w.phone}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="hidden lg:inline">
                        <Pill tone={tone[status] ?? "gray"}>{status}</Pill>
                      </span>
                      <Select
                        value={status}
                        onValueChange={(v) => {
                          const nextStatus = v as (typeof STATUSES)[number];
                          if (workers.some((worker) => worker.id === w.id))
                            updateStatus(w.id, nextStatus);
                          else
                            setApplicationStatuses((current) => ({
                              ...current,
                              [w.id]: nextStatus,
                            }));
                        }}
                      >
                        <SelectTrigger className="h-9 w-28 capitalize">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUSES.map((s) => (
                            <SelectItem key={s} value={s} className="capitalize">
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {loading && (
              <TableRow>
                <TableCell colSpan={4}>Loading job applicants…</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </AppShell>
  );
}
