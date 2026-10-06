import { createFileRoute, Link } from "@tanstack/react-router";
import { RoleSwitcher } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => seo("Safe city jobs in Kathmandu", "Sahar Jaane helps rural workers find vetted Kathmandu jobs and helps agencies keep placements that last."),
  component: Index,
});

const navLinks = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#for-workers", label: "For Workers" },
  { href: "#for-agencies", label: "For Agencies" },
  { href: "#cost-of-living", label: "Cost of Living" },
];

const steps = [
  { title: "Check the real cost", body: "See rent, food, and transport costs for your target neighborhood before you decide." },
  { title: "See if the wage works", body: "Run the budget simulator to know if the offered wage actually covers your living costs." },
  { title: "Take a verified job", body: "Browse vetted listings and read real reviews from workers who worked there before you." },
];

const features = [
  { title: "Verified Listings", body: "Every job is manually checked before it's shown." },
  { title: "Real Cost Data", body: "Neighborhood cost-of-living figures collected from real rent and expense data, not guesses." },
  { title: "Employer Reviews", body: "Read what past workers actually experienced before you accept a job." },
  { title: "Built for Agencies Too", body: "Agencies use the same data to place workers who actually stay." },
];

const stats = [
  { value: "6", label: "Kathmandu neighborhoods covered" },
  { value: "3", label: "Sectors: hospitality, construction, retail" },
  { value: "1 goal", label: "Built to reduce early job dropout" },
];

function Index() {
  return (
    <div className="min-h-screen scroll-smooth bg-background">
      <header className="sticky top-0 z-20 border-b-2 border-foreground bg-background">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <span className="min-w-0 flex-1 truncate font-display text-xl">Sahar Jaane</span>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {navLinks.map((n) => (
              <a key={n.href} href={n.href} className="rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
                {n.label}
              </a>
            ))}
          </nav>
          <RoleSwitcher />
          <Button asChild size="sm"><Link to="/login">Log in</Link></Button>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2 md:hidden" aria-label="Main">
          {navLinks.map((n) => (
            <a key={n.href} href={n.href} className="whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-semibold text-muted-foreground">
              {n.label}
            </a>
          ))}
        </nav>
      </header>

      <section className="mx-auto max-w-5xl scroll-mt-28 px-4 pb-12 pt-8">
        <p className="font-bold uppercase tracking-widest text-primary">सहर जाने · Going to the city</p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl leading-[1.05] sm:text-6xl">
          Know the job. Know the cost. Then go to Kathmandu.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Vetted jobs, honest living costs and real worker reviews — so the move to the city actually pays.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <div id="for-workers" className="scroll-mt-28 rounded-lg border-2 border-foreground bg-card p-6">
            <h2 className="font-display text-2xl">I am a worker</h2>
            <p className="mt-2 text-muted-foreground">Find jobs, check your budget, read employer reviews.</p>
            <div className="mt-5 flex gap-2">
              <Button asChild size="lg"><Link to="/login" search={{ role: "worker" }}>Log in</Link></Button>
              <Button asChild size="lg" variant="outline"><Link to="/register" search={{ role: "worker" }}>Register</Link></Button>
            </div>
          </div>
          <div id="for-agencies" className="scroll-mt-28 rounded-lg border-2 border-foreground bg-secondary p-6 text-secondary-foreground">
            <h2 className="font-display text-2xl">I work at an agency</h2>
            <p className="mt-2 opacity-85">Manage candidates, employers and placements that stay.</p>
            <div className="mt-5 flex gap-2">
              <Button asChild size="lg" variant="secondary" className="bg-background text-foreground hover:bg-background/90"><Link to="/login" search={{ role: "agency_staff" }}>Log in</Link></Button>
              <Button asChild size="lg" variant="outline" className="border-secondary-foreground bg-transparent text-secondary-foreground"><Link to="/register" search={{ role: "agency_staff" }}>Register</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-5xl scroll-mt-28 px-4 py-16">
        <p className="font-bold uppercase tracking-widest text-primary">How it works</p>
        <h2 className="mt-2 font-display text-3xl sm:text-4xl">Three steps before you move</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-lg border-2 border-foreground bg-card p-6">
              <span className="grid h-10 w-10 place-items-center rounded-md bg-primary font-display text-lg text-primary-foreground">{i + 1}</span>
              <h3 className="mt-4 font-display text-xl">{s.title}</h3>
              <p className="mt-2 text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="cost-of-living" className="mx-auto max-w-5xl scroll-mt-28 px-4 py-16">
        <p className="font-bold uppercase tracking-widest text-primary">Why Sahar Jaane</p>
        <h2 className="mt-2 font-display text-3xl sm:text-4xl">Honest information, both sides</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="rounded-lg border-2 border-foreground bg-card p-5">
              <h3 className="font-display text-lg">{f.title}</h3>
              <p className="mt-2 text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y-2 border-foreground bg-secondary text-secondary-foreground">
        <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label}>
              <div className="font-display text-4xl">{s.value}</div>
              <p className="mt-1 opacity-85">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      <footer id="about" className="mx-auto max-w-5xl px-4 pb-8 pt-16">
        <div className="grid gap-8 sm:grid-cols-3">
          <div>
            <p className="font-display text-xl">Sahar Jaane</p>
            <p className="mt-1 text-muted-foreground">सहर जाने — Going to the City</p>
          </div>
          <nav aria-label="Footer" className="flex flex-col gap-2 text-sm font-semibold">
            <a href="#about" className="hover:underline">About</a>
            <a href="#how-it-works" className="hover:underline">How it works</a>
            <a href="#for-workers" className="hover:underline">For Workers</a>
            <a href="#for-agencies" className="hover:underline">For Agencies</a>
            <Link to="/rights" className="hover:underline">Labor Rights Info</Link>
          </nav>
          <div className="text-sm">
            <p className="font-semibold">Contact</p>
            <a href="mailto:hello@saharjaane.example" className="text-muted-foreground underline">hello@saharjaane.example</a>
          </div>
        </div>
        <p className="mt-10 border-t pt-6 text-sm text-muted-foreground">© 2026 Sahar Jaane. Built for Nepal's rural-to-urban workforce.</p>
      </footer>
    </div>
  );
}
