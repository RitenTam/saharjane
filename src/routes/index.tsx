import { createFileRoute, Link } from "@tanstack/react-router";
import { RoleSwitcher } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => seo("Safe city jobs in Kathmandu", "Sahar Jaane helps rural workers find vetted Kathmandu jobs and helps agencies keep placements that last."),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4">
        <span className="truncate font-display text-xl">Sahar Jaane</span>
        <RoleSwitcher />
      </header>
      <section className="mx-auto max-w-5xl px-4 pb-12 pt-8">
        <p className="font-bold uppercase tracking-widest text-primary">सहर जाने · Going to the city</p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl leading-[1.05] sm:text-6xl">
          Know the job. Know the cost. Then go to Kathmandu.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Vetted jobs, honest living costs and real worker reviews — so the move to the city actually pays.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border-2 border-foreground bg-card p-6">
            <h2 className="font-display text-2xl">I am a worker</h2>
            <p className="mt-2 text-muted-foreground">Find jobs, check your budget, read employer reviews.</p>
            <div className="mt-5 flex gap-2">
              <Button asChild size="lg"><Link to="/login" search={{ role: "worker" }}>Log in</Link></Button>
              <Button asChild size="lg" variant="outline"><Link to="/register" search={{ role: "worker" }}>Register</Link></Button>
            </div>
          </div>
          <div className="rounded-lg border-2 border-foreground bg-secondary p-6 text-secondary-foreground">
            <h2 className="font-display text-2xl">I work at an agency</h2>
            <p className="mt-2 opacity-85">Manage candidates, employers and placements that stay.</p>
            <div className="mt-5 flex gap-2">
              <Button asChild size="lg" variant="secondary" className="bg-background text-foreground hover:bg-background/90"><Link to="/login" search={{ role: "agency_staff" }}>Log in</Link></Button>
              <Button asChild size="lg" variant="outline" className="border-secondary-foreground bg-transparent text-secondary-foreground"><Link to="/register" search={{ role: "agency_staff" }}>Register</Link></Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
