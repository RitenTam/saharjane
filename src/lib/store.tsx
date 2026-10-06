import { createContext, useContext, useState, type ReactNode } from "react";
import * as seed from "@/data/mock";
import type { Employer, JobListing, Placement, Review, Role, User, Neighborhood } from "@/data/mock";

// In-memory "database". Replace with API calls inside src/hooks/use-data.ts later.
interface Store {
  session: User | null;
  role: Role;
  setRole: (r: Role) => void;
  login: (role: Role, name?: string) => void;
  logout: () => void;
  setSession: React.Dispatch<React.SetStateAction<User | null>>;
  readNotificationIds: string[];
  setReadNotificationIds: React.Dispatch<React.SetStateAction<string[]>>;
  users: User[];
  neighborhoods: Neighborhood[];
  employers: Employer[];
  jobListings: JobListing[];
  placements: Placement[];
  reviews: Review[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  setEmployers: React.Dispatch<React.SetStateAction<Employer[]>>;
  setJobListings: React.Dispatch<React.SetStateAction<JobListing[]>>;
  setPlacements: React.Dispatch<React.SetStateAction<Placement[]>>;
  setReviews: React.Dispatch<React.SetStateAction<Review[]>>;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState(() => [...seed.users]);
  const [employers, setEmployers] = useState(() => [...seed.employers]);
  const [jobListings, setJobListings] = useState(() => [...seed.jobListings]);
  const [placements, setPlacements] = useState(() => [...seed.placements]);
  const [reviews, setReviews] = useState(() => [...seed.reviews]);
  const [session, setSession] = useState<User | null>(seed.users[0] ?? null);

  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);

  const login = (role: Role, name?: string) => {
    const base = users.find((u) => u.role === role)!;
    setSession(name ? { ...base, name } : base);
  };

  return (
    <Ctx.Provider
      value={{
        session,
        role: session?.role ?? "worker",
        setRole: (r) => login(r),
        login,
        logout: () => setSession(null),
        setSession,
        readNotificationIds,
        setReadNotificationIds,
        users,
        neighborhoods: seed.neighborhoods,
        employers,
        jobListings,
        placements,
        reviews,
        setUsers,
        setEmployers,
        setJobListings,
        setPlacements,
        setReviews,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore outside StoreProvider");
  return c;
}

export const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
