import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import * as seed from "@/data/mock";
import type {
  Employer,
  JobListing,
  Placement,
  Review,
  Role,
  User,
  Neighborhood,
} from "@/data/mock";
import { profileToUser, type ProfileRow } from "@/lib/auth-profile";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";

interface Store {
  session: User | null;
  role: Role;
  authLoading: boolean;
  profileError: string | null;
  logout: () => Promise<void>;
  login: (role: Role, displayName?: string) => void;
  setSession: React.Dispatch<React.SetStateAction<User | null>>;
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
  const [session, setSession] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setAuthLoading(false);
      return;
    }

    let active = true;
    let authChange = 0;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, authSession) => {
      const change = ++authChange;
      setProfileError(null);

      if (!authSession?.user) {
        setSession(null);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      setTimeout(() => {
        if (!active || change !== authChange) return;

        void (async () => {
          const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", authSession.user.id)
            .maybeSingle();

          if (!active || change !== authChange) return;

          if (error) {
            console.error("Failed to load the authenticated user's profile", error);
            setProfileError(
              "Your account is signed in, but its profile could not be loaded. Check the Supabase profiles migration and database access policies.",
            );
            setSession(userFromAuth(authSession.user));
          } else if (!data || data.id !== authSession.user.id) {
            console.error(
              "No profile exists for the authenticated Supabase user",
              authSession.user.id,
            );
            setProfileError(
              "Your account is signed in, but no matching profile was found. Apply the Supabase profiles migration.",
            );
            setSession(userFromAuth(authSession.user));
          } else {
            setSession(profileToUser(data as ProfileRow));
          }

          setAuthLoading(false);
        })();
      }, 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const login = (role: Role, displayName?: string) => {
    setSession({
      id: `demo-${role}`,
      name: displayName?.trim() || (role === "worker" ? "Demo worker" : "Demo agency staff"),
      role,
    });
  };

  return (
    <Ctx.Provider
      value={{
        session,
        role: session?.role ?? "worker",
        authLoading,
        profileError,
        logout,
        login,
        setSession,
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

function userFromAuth(user: {
  id: string;
  email?: string;
  user_metadata: Record<string, unknown>;
}): User {
  const name = user.user_metadata["full_name"];
  const metadataRole = user.user_metadata["role"];
  const role: Role = metadataRole === "agency_staff" ? "agency_staff" : "worker";

  return {
    id: user.id,
    name: typeof name === "string" && name.trim() ? name : (user.email ?? ""),
    role,
    ...(user.email ? { email: user.email } : {}),
    ...(typeof user.user_metadata["phone"] === "string"
      ? { phone: user.user_metadata["phone"] }
      : {}),
  };
}

export const uid = (p: string) =>
  `${p}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
