import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Pill, type Tone } from "@/components/Bits";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useWorkers } from "@/hooks/use-data";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/agency/candidates")({
  head: () => seo("Candidate pipeline", "Track migrant worker candidates from application to placement."),
  component: Candidates,
});

const STATUSES = ["applied", "placed", "active", "exited"] as const;
const tone: Record<string, Tone> = { applied: "gray", placed: "blue", active: "green", exited: "red" };

function Candidates() {
  const { workers, updateStatus } = useWorkers();
  const [f, setF] = useState<string>("all");
  const list = workers.filter((w) => f === "all" || w.pipelineStatus === f);
  return (
    <AppShell>
      <PageHeader title="Candidates" sub={`${workers.length} workers in pipeline`} />
      <div className="mb-4 flex gap-2 overflow-x-auto">
        {["all", ...STATUSES].map((s) => (
          <button key={s} onClick={() => setF(s)} className={cn("whitespace-nowrap rounded-md border-2 border-foreground px-3 py-1.5 text-sm font-bold capitalize", f === s ? "bg-foreground text-background" : "bg-card")}>
            {s} {s !== "all" && `(${workers.filter((w) => w.pipelineStatus === s).length})`}
          </button>
        ))}
      </div>
      <div className="rounded-lg border-2 border-foreground bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Name</TableHead><TableHead className="hidden sm:table-cell">From</TableHead><TableHead className="hidden md:table-cell">Phone</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>
            {list.map((w) => (
              <TableRow key={w.id}>
                <TableCell className="font-semibold">{w.name}</TableCell>
                <TableCell className="hidden sm:table-cell">{w.district}</TableCell>
                <TableCell className="hidden md:table-cell">{w.phone}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="hidden lg:inline"><Pill tone={tone[w.pipelineStatus ?? "applied"] ?? "gray"}>{w.pipelineStatus}</Pill></span>
                    <Select value={w.pipelineStatus ?? "applied"} onValueChange={(v) => updateStatus(w.id, v as (typeof STATUSES)[number])}>
                      <SelectTrigger className="h-9 w-28 capitalize"><SelectValue /></SelectTrigger>
                      <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AppShell>
  );
}
