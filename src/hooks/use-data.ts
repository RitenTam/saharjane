// Service layer. UI only talks to these hooks; swap internals for real API calls later.
import { useStore, uid } from "@/lib/store";
import type { Employer, JobListing, Neighborhood, Placement, Review, User } from "@/data/mock";

export const npr = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

export function monthlyCost(n: Neighborhood) {
  return n.avgRent + n.avgFoodCost + n.avgTransportCost;
}

/** Retention risk: compares wage to the neighborhood's cost of living. */
export function computeRisk(wage: number, n?: Neighborhood): Placement["riskFlag"] {
  if (!n) return "medium";
  const leftover = wage - monthlyCost(n);
  if (leftover < 2000) return "high";
  if (leftover < 5000) return "medium";
  return "low";
}

export function useSession() {
  const { session, role, setRole, login, logout } = useStore();
  return { session, role, setRole, login, logout };
}

export function useNeighborhoods() {
  const { neighborhoods } = useStore();
  return { neighborhoods, getById: (id: string) => neighborhoods.find((n) => n.id === id) };
}

export function useWorkers() {
  const { users, setUsers } = useStore();
  const workers = users.filter((u) => u.role === "worker");
  return {
    workers,
    getById: (id: string) => users.find((u) => u.id === id),
    updateStatus: (id: string, pipelineStatus: NonNullable<(typeof users)[0]["pipelineStatus"]>) =>
      setUsers((p) => p.map((u) => (u.id === id ? { ...u, pipelineStatus } : u))),
  };
}

export function useEmployers() {
  const { employers, setEmployers } = useStore();
  return {
    employers,
    getById: (id: string) => employers.find((e) => e.id === id),
    create: (e: Omit<Employer, "id">) => setEmployers((p) => [...p, { ...e, id: uid("e") }]),
    update: (e: Employer) => setEmployers((p) => p.map((x) => (x.id === e.id ? e : x))),
  };
}

export function useJobListings() {
  const { jobListings, setJobListings } = useStore();
  return {
    jobListings,
    getById: (id: string) => jobListings.find((j) => j.id === id),
    create: (j: Omit<JobListing, "id">) => setJobListings((p) => [...p, { ...j, id: uid("j") }]),
    update: (j: JobListing) => setJobListings((p) => p.map((x) => (x.id === j.id ? j : x))),
  };
}

export function usePlacements() {
  const { placements, setPlacements, setUsers } = useStore();
  return {
    placements,
    create: (p: Omit<Placement, "id">) => {
      setPlacements((prev) => [{ ...p, id: uid("p") }, ...prev]);
      setUsers((prev) => prev.map((u) => (u.id === p.workerId ? { ...u, pipelineStatus: "placed" } : u)));
    },
    /** Worker applies to a job: records an "applied" placement without changing pipeline status. */
    apply: (workerId: string, jobListingId: string, riskFlag: Placement["riskFlag"]) =>
      setPlacements((prev) => [
        { id: uid("p"), workerId, jobListingId, status: "applied", placementDate: new Date().toISOString().slice(0, 10), riskFlag },
        ...prev,
      ]),
    updateStatus: (id: string, status: Placement["status"]) =>
      setPlacements((prev) => prev.map((x) => (x.id === id ? { ...x, status } : x))),
  };
}

export function useReviews() {
  const { reviews, setReviews } = useStore();
  return {
    reviews,
    forEmployer: (employerId: string) => reviews.filter((r) => r.employerId === employerId),
    create: (r: Omit<Review, "id" | "createdAt">) =>
      setReviews((p) => [{ ...r, id: uid("r"), createdAt: new Date().toISOString().slice(0, 10) }, ...p]),
  };
}

export const STATUS_LABEL: Record<Placement["status"], string> = {
  applied: "Applied",
  on_hold: "On Hold",
  accepted: "Accepted",
  rejected: "Rejected",
  active: "Accepted",
  retained_30: "Accepted",
  exited_early: "Ended",
};

/** Edit the current worker's own profile; keeps session and user record in sync. */
export function useProfile() {
  const { session, users, setUsers, setSession } = useStore();
  const user = session ? users.find((u) => u.id === session.id) ?? session : null;
  return {
    user,
    save: (patch: Partial<Pick<User, "name" | "email" | "phone" | "neighborhoodId" | "landmark">>) => {
      if (!session) return;
      setUsers((p) => p.map((u) => (u.id === session.id ? { ...u, ...patch } : u)));
      setSession((s) => (s ? { ...s, ...patch } : s));
    },
  };
}

/** Applications of the current worker, newest first. */
export function useMyApplications() {
  const { session, placements } = useStore();
  return session ? placements.filter((p) => p.workerId === session.id) : [];
}

/** In-app notifications derived from the worker's placement statuses. */
export function useNotifications() {
  const { readNotificationIds, setReadNotificationIds, jobListings } = useStore();
  const apps = useMyApplications();
  const items = apps
    .filter((p) => p.status !== "applied")
    .map((p) => ({
      id: `${p.id}:${p.status}`,
      text: `Your application for ${jobListings.find((j) => j.id === p.jobListingId)?.title ?? "a job"} is ${STATUS_LABEL[p.status]}`,
      status: p.status,
    }));
  const unread = items.filter((i) => !readNotificationIds.includes(i.id)).length;
  return {
    items,
    unread,
    markAllRead: () => setReadNotificationIds((r) => [...new Set([...r, ...items.map((i) => i.id)])]),
  };
}
