import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box, Pill, sectorLabel, Stars } from "@/components/Bits";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useEmployers, useReviews, useSession, useWorkers } from "@/hooks/use-data";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ratings")({
  head: () => seo("Employer ratings", "Read honest worker reviews of Kathmandu employers and add your own."),
  component: Ratings,
});

function Ratings() {
  const { employers } = useEmployers();
  const { forEmployer, create } = useReviews();
  const { getById: worker } = useWorkers();
  const { session } = useSession();
  const [sel, setSel] = useState(() => employers[0]?.id ?? "");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const selectedEmployer = employers.find((e) => e.id === sel);
  const list = forEmployer(sel);
  const avg = list.length ? list.reduce((a, r) => a + r.rating, 0) / list.length : 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!rating) { toast.error("Choose a star rating"); return; }
    create({ employerId: sel, workerId: session?.role === "worker" ? session.id : "u1", rating, comment: comment.trim() });
    setRating(0);
    setComment("");
    toast.success("Thank you! Your review was added.");
  };

  return (
    <AppShell>
      <PageHeader title="Employer ratings" sub="Reviews from workers who worked there." />
      <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <div className="flex gap-2 overflow-x-auto lg:flex-col">
          {employers.map((e) => {
            const r = forEmployer(e.id);
            const a = r.length ? r.reduce((x, y) => x + y.rating, 0) / r.length : 0;
            return (
              <button key={e.id} onClick={() => setSel(e.id)} className={cn("min-w-52 rounded-md border-2 border-foreground p-3 text-left", sel === e.id ? "bg-foreground text-background" : "bg-card")}>
                <div className="font-bold leading-tight">{e.name}</div>
                <div className="text-sm opacity-80">{a ? `${a.toFixed(1)} ★` : "No reviews"} · {r.length}</div>
              </button>
            );
          })}
        </div>
        <div className="space-y-4">
          <Box>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-2xl">{selectedEmployer?.name ?? "No employers available"}</h2>
              {selectedEmployer && <Pill tone="blue">{sectorLabel(selectedEmployer.sector)}</Pill>}
            </div>
            <p className="mt-1 text-lg">{avg ? <><Stars value={avg} /> <b>{avg.toFixed(1)}</b> from {list.length} reviews</> : "No reviews yet."}</p>
          </Box>
          <form onSubmit={submit} className="space-y-3 rounded-lg border-2 border-dashed border-foreground p-4">
            <h3 className="font-bold">Write a review</h3>
            <div className="flex gap-1" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((s) => (
                <button type="button" key={s} onClick={() => setRating(s)} aria-label={`${s} stars`} className={cn("text-4xl leading-none", s <= rating ? "text-warning" : "text-border")}>★</button>
              ))}
            </div>
            <Label htmlFor="c" className="sr-only">Comment</Label>
            <Textarea id="c" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Pay on time? Hours fair? Safe?" className="text-base" />
            <Button type="submit" size="lg">Submit review</Button>
          </form>
          {list.map((r) => (
            <Box key={r.id}>
              <div className="flex justify-between gap-2"><Stars value={r.rating} /><span className="text-sm text-muted-foreground">{r.createdAt}</span></div>
              {r.comment && <p className="mt-2 text-lg">“{r.comment}”</p>}
              <p className="mt-1 text-sm text-muted-foreground">— {worker(r.workerId)?.name.split(" ")[0] ?? "Worker"}</p>
            </Box>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
