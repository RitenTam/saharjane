import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Pill, sectorLabel } from "@/components/Bits";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useEmployers } from "@/hooks/use-data";
import { AGENCY_ID, SECTORS, type Employer, type Sector } from "@/data/mock";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/agency/employers")({
  head: () => seo("Employer clients", "Manage your agency's employer clients in Kathmandu."),
  component: Employers,
});

const blank = { name: "", sector: "hospitality" as Sector, location: "", contact: "", createdByAgencyId: AGENCY_ID };

function Employers() {
  const { employers, create, update } = useEmployers();
  const [editing, setEditing] = useState<Employer | Omit<Employer, "id"> | null>(null);

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim() || !editing.location.trim()) { toast.error("Name and location are required"); return; }
    if ("id" in editing) update(editing);
    else create(editing);
    toast.success("Employer saved");
    setEditing(null);
  };

  return (
    <AppShell>
      <PageHeader title="Employers" sub={`${employers.length} clients`} action={<Button size="lg" onClick={() => setEditing({ ...blank })}>+ Add employer</Button>} />
      <div className="rounded-lg border-2 border-foreground bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Sector</TableHead><TableHead className="hidden sm:table-cell">Location</TableHead><TableHead className="hidden md:table-cell">Contact</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {employers.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-semibold">{e.name}</TableCell>
                <TableCell><Pill tone="blue">{sectorLabel(e.sector)}</Pill></TableCell>
                <TableCell className="hidden sm:table-cell">{e.location}</TableCell>
                <TableCell className="hidden md:table-cell">{e.contact}</TableCell>
                <TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => setEditing({ ...e })}>Edit</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing && "id" in editing ? "Edit employer" : "Add employer"}</DialogTitle></DialogHeader>
          {editing && (
            <form onSubmit={save} className="space-y-3">
              <div className="space-y-1.5"><Label htmlFor="en">Name</Label><Input id="en" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Sector</Label>
                <Select value={editing.sector} onValueChange={(v) => setEditing({ ...editing, sector: v as Sector })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{SECTORS.map((s) => <SelectItem key={s} value={s}>{sectorLabel(s)}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label htmlFor="el">Location</Label><Input id="el" value={editing.location} onChange={(e) => setEditing({ ...editing, location: e.target.value })} /></div>
              <div className="space-y-1.5"><Label htmlFor="ec">Contact</Label><Input id="ec" value={editing.contact} onChange={(e) => setEditing({ ...editing, contact: e.target.value })} /></div>
              <Button type="submit" className="w-full" size="lg">Save</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
