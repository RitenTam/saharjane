import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useSession } from "@/hooks/use-data";
import type { Role } from "@/data/mock";
import { cn } from "@/lib/utils";

const workerNav = [
  { to: "/jobs", label: "Jobs" },
  { to: "/cost-of-living", label: "Living costs" },
  { to: "/budget", label: "Budget" },
  { to: "/ratings", label: "Ratings" },
  { to: "/rights", label: "Your rights" },
] as const;

const agencyNav = [
  { to: "/agency", label: "Dashboard" },
  { to: "/agency/candidates", label: "Candidates" },
  { to: "/agency/employers", label: "Employers" },
  { to: "/agency/listings", label: "Listings" },
  { to: "/agency/placements", label: "Placements" },
] as const;

export function RoleSwitcher() {
  const { role, setRole } = useSession();
  const navigate = useNavigate();
  const pick = (r: Role) => {
    setRole(r);
    navigate({ to: r === "worker" ? "/jobs" : "/agency" });
  };
  return (
    <div className="flex shrink-0 rounded-md border-2 border-foreground p-0.5 text-xs font-bold" role="group" aria-label="Demo role">
      {(["worker", "agency_staff"] as Role[]).map((r) => (
        <button
          key={r}
          onClick={() => pick(r)}
          aria-pressed={role === r}
          className={cn("rounded px-2.5 py-1.5", role === r ? "bg-foreground text-background" : "text-foreground")}
        >
          {r === "worker" ? "Worker" : "Agency"}
        </button>
      ))}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { role, session, logout } = useSession();
  const nav = role === "worker" ? workerNav : agencyNav;
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b-2 border-foreground bg-background">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary font-display text-lg text-primary-foreground">स</span>
            <span className="truncate font-display text-xl">Sahar Jaane</span>
          </Link>
          <RoleSwitcher />
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground"
              activeProps={{ className: "bg-primary !text-primary-foreground" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <footer className="mx-auto max-w-6xl border-t px-4 py-6 text-sm text-muted-foreground">
        {session ? (
          <span>
            Demo session: <b className="text-foreground">{session.name}</b> ·{" "}
            <Link to="/login" onClick={logout} className="underline">Log out</Link>
          </span>
        ) : (
          <Link to="/login" className="underline">Log in</Link>
        )}
      </footer>
    </div>
  );
}

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-3xl leading-tight">{title}</h1>
        {sub && <p className="mt-1 text-muted-foreground">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
