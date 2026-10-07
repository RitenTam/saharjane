import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Pill, riskTone, sectorLabel } from "@/components/Bits";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { computeRisk, npr, useEmployers, useJobListings, useNeighborhoods } from "@/hooks/use-data";
import type { JobListing } from "@/data/mock";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/agency/listings")({
  head: () => seo("Job listings", "Create and edit job listings tied to employers and neighborhoods."),
  component: Listings,
});

type Draft = Omit<JobListing, "id"> & { id?: string };

function Listings() {
  const { jobListings, create, update } = useJobListings();
  const { employers, getById: emp } = useEmployers();
  const { neighborhoods, getById: hood } = useNeighborhoods();
  const [d, setD] = useState<Draft | null>(null);

  const open = (j?: JobListing) => {
    if (j) {
      setD({ ...j });
      return;
    }
    if (!employers.length || !neighborhoods.length) {
      toast.error("Add an employer and make sure neighborhoods are available before creating a listing.");
      return;
    }
    setD({ title: "", sector: employers[0].sector, wage: 17300, neighborhoodId: neighborhoods[0].id, employerId: employers[0].id, vettedStatus: "pending", description: "" });
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!d || !d.title.trim() || !d.wage) { toast.error("Title and wage are required"); return; }
    const sector = emp(d.employerId)?.sector ?? d.sector;
    try {
      if (d.id) await update({ ...d, sector, id: d.id });
      else await create({ ...d, sector });
      toast.success("Listing saved");
      setD(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the listing.");
    }
  };

  return (
    <AppShell>
      <PageHeader title="Job listings" sub={`${jobListings.length} listings`} action={<Button size="lg" onClick={() => open()}>+ New listing</Button>} />
      <div className="rounded-lg border-2 border-foreground bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Job</TableHead><TableHead>Wage</TableHead><TableHead className="hidden md:table-cell">Area</TableHead><TableHead className="hidden sm:table-cell">Risk</TableHead><TableHead className="hidden md:table-cell">Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {jobListings.map((j) => {
              const r = computeRisk(j.wage, hood(j.neighborhoodId));
              return (
                <TableRow key={j.id}>
                  <TableCell><div className="font-semibold">{j.title}</div><div className="text-sm text-muted-foreground">{emp(j.employerId)?.name} · {sectorLabel(j.sector)}</div></TableCell>
                  <TableCell className="font-semibold">{npr(j.wage)}</TableCell>
                  <TableCell className="hidden md:table-cell">{hood(j.neighborhoodId)?.name}</TableCell>
                  <TableCell className="hidden sm:table-cell"><Pill tone={riskTone(r)}>{r}</Pill></TableCell>
                  <TableCell className="hidden md:table-cell"><Pill tone={j.vettedStatus === "vetted" ? "green" : "gray"}>{j.vettedStatus}</Pill></TableCell>
                  <TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => open(j)}>Edit</Button></TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <Dialog open={!!d} onOpenChange={(o) => !o && setD(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{d?.id ? "Edit listing" : "New listing"}</DialogTitle></DialogHeader>
          {d && (
            <form onSubmit={save} className="space-y-3">
              <div className="space-y-1.5"><Label htmlFor="t">Job title</Label><Input id="t" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} /></div>
              <div className="space-y-1.5"><Label htmlFor="w">Monthly wage (Rs)</Label><Input id="w" inputMode="numeric" value={d.wage || ""} onChange={(e) => setD({ ...d, wage: Number(e.target.value.replace(/\D/g, "")) })} /></div>
              <div className="space-y-1.5"><Label>Employer</Label>
                <Select value={d.employerId} onValueChange={(v) => setD({ ...d, employerId: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{employers.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Neighborhood</Label>
                <Select value={d.neighborhoodId} onValueChange={(v) => setD({ ...d, neighborhoodId: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{neighborhoods.map((n) => <SelectItem key={n.id} value={n.id}>{n.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Vetting</Label>
                <Select value={d.vettedStatus} onValueChange={(v) => setD({ ...d, vettedStatus: v as JobListing["vettedStatus"] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="pending">Pending</SelectItem><SelectItem value="vetted">Vetted</SelectItem></SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" size="lg">Save</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
