import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useNotifications, useSession } from "@/hooks/use-data";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const workerNav = [
  { to: "/jobs", label: "Jobs" },
  { to: "/trainings", label: "Training programs" },
  { to: "/cost-of-living", label: "Living costs" },
  { to: "/budget", label: "Budget" },
  { to: "/ratings", label: "Ratings" },
  { to: "/rights", label: "Your rights" },
  { to: "/applications", label: "My applications" },
  { to: "/profile", label: "Profile" },
] as const;

const agencyNav = [
  { to: "/agency", label: "Dashboard" },
  { to: "/agency/candidates", label: "Candidates" },
  { to: "/agency/employers", label: "Employers" },
  { to: "/agency/listings", label: "Listings" },
  { to: "/agency/trainings", label: "Training programs" },
  { to: "/agency/placements", label: "Placements" },
] as const;

function NotificationBell() {
  const { items, unread, error, markAllRead } = useNotifications();
  return (
    <Popover onOpenChange={(open) => {
      if (open) void markAllRead().catch((reason: unknown) => {
        toast.error(reason instanceof Error ? reason.message : "Could not mark notifications as read.");
      });
    }}>
      <PopoverTrigger asChild>
        <button className="relative grid h-9 w-9 place-items-center rounded-md border-2 border-foreground" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-xs font-bold text-destructive-foreground">{unread}</span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 border-2 border-foreground p-0">
        <p className="border-b px-4 py-2 font-display">Notifications</p>
        {error && <p role="alert" className="px-4 py-3 text-sm text-destructive">Could not load notifications: {error}</p>}
        {items.length === 0 ? (
          <p className="px-4 py-3 text-sm text-muted-foreground">No updates yet.</p>
        ) : (
          <ul className="max-h-80 divide-y overflow-y-auto">
            {items.map((i) => <li key={i.id} className="px-4 py-3 text-sm">{i.text}</li>)}
          </ul>
        )}
        <Link to="/applications" className="block border-t px-4 py-2 text-sm font-bold underline">View all applications</Link>
      </PopoverContent>
    </Popover>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { role, session, authLoading, profileError, logout } = useSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [logoutError, setLogoutError] = useState("");
  const nav = role === "worker" ? workerNav : agencyNav;
  const agencyRoute = pathname.startsWith("/agency");
  const workerRoute = !agencyRoute;
  const wrongRole = session && ((agencyRoute && role !== "agency_staff") || (workerRoute && role !== "worker"));

  useEffect(() => {
    if (!authLoading && !session) {
      void navigate({ to: "/login", replace: true });
    } else if (!authLoading && wrongRole) {
      void navigate({ to: role === "worker" ? "/jobs" : "/agency", replace: true });
    }
  }, [authLoading, navigate, role, session, wrongRole]);

  const handleLogout = async () => {
    setLogoutError("");
    try {
      await logout();
    } catch (error) {
      console.error("Failed to sign out from Supabase", error);
      setLogoutError(error instanceof Error ? error.message : "Could not log out. Please try again.");
    }
  };

  if (authLoading || !session || wrongRole) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground" role="status">Checking your session...</div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b-2 border-foreground bg-background">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary font-display text-lg text-primary-foreground">स</span>
            <span className="truncate font-display text-xl">Sahar Jaane</span>
          </Link>
          <div className="flex items-center gap-3">
            {role === "worker" && <NotificationBell />}
            <span className="hidden text-sm font-semibold sm:inline">{session.name}</span>
            <button type="button" onClick={() => void handleLogout()} className="rounded-md border-2 border-foreground px-3 py-1.5 text-sm font-bold">
              Log out
            </button>
          </div>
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
      {profileError && (
        <p role="alert" className="mx-auto mt-4 max-w-6xl px-4 text-sm font-semibold text-destructive">{profileError}</p>
      )}
      {logoutError && (
        <p role="alert" className="mx-auto mt-4 max-w-6xl px-4 text-sm font-semibold text-destructive">{logoutError}</p>
      )}
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <footer className="mx-auto max-w-6xl border-t px-4 py-6 text-sm text-muted-foreground">
        Signed in as <b className="text-foreground">{session.email ?? session.name}</b>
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
