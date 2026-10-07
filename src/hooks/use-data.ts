// Service layer. UI only talks to these hooks; swap internals for real API calls later.
import { useEffect, useState } from "react";
import { useStore, uid } from "@/lib/store";
import { profileToUser, type ProfileRow } from "@/lib/auth-profile";
import { employers as seedEmployers, jobListings as seedJobListings, neighborhoods as seedNeighborhoods, placements as seedPlacements, reviews as seedReviews, type Employer, type JobListing, type Neighborhood, type Placement, type Review, type Role, type User } from "@/data/mock";
import { supabase } from "@/lib/supabaseClient";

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
  const { session, role, authLoading, profileError, logout } = useStore();
  return { session, role, authLoading, profileError, logout };
}

export function useAuth() {
  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError) {
      throw new Error(`Signed in, but the profile could not be loaded: ${profileError.message}`);
    }
    if (!profile || profile.id !== data.user.id) {
      throw new Error("Signed in, but no matching profile was found. Apply the Supabase profiles migration.");
    }

    return profile.role === "agency_staff" ? "agency_staff" : "worker";
  };

  const signUp = async (details: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
    role: Role;
  }) => {
    const { data, error } = await supabase.auth.signUp({
      email: details.email,
      password: details.password,
      options: {
        data: {
          full_name: details.fullName,
          phone: details.phone,
          role: details.role,
        },
      },
    });

    if (error) throw error;
    if (data.user?.identities?.length === 0) {
      throw new Error("An account with this email may already exist. Try logging in.");
    }

    return { hasSession: data.session !== null };
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    const { data, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!data.user.email) throw new Error("The signed-in account does not have an email address.");

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: data.user.email,
      password: currentPassword,
    });
    if (signInError) {
      if (signInError.code === "invalid_credentials") {
        throw new Error("The current password is incorrect.");
      }
      throw signInError;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  return { signIn, signUp, changePassword };
}

type NeighborhoodRow = {
  id?: string;
  name?: string;
  avgRent?: number | string | null;
  avgFoodCost?: number | string | null;
  avgTransportCost?: number | string | null;
  avg_rent?: number | string | null;
  avg_food_cost?: number | string | null;
  avg_transport_cost?: number | string | null;
};

function readNumber(row: NeighborhoodRow, camelKey: "avgRent" | "avgFoodCost" | "avgTransportCost", snakeKey: "avg_rent" | "avg_food_cost" | "avg_transport_cost") {
  const value = row[camelKey] ?? row[snakeKey];
  const parsed = typeof value === "string" ? Number(value) : value;
  return Number.isFinite(parsed) ? Number(parsed) : 0;
}

function normalizeNeighborhood(row: NeighborhoodRow): Neighborhood | null {
  if (!row.id || !row.name) return null;
  return {
    id: row.id,
    name: row.name,
    avgRent: readNumber(row, "avgRent", "avg_rent"),
    avgFoodCost: readNumber(row, "avgFoodCost", "avg_food_cost"),
    avgTransportCost: readNumber(row, "avgTransportCost", "avg_transport_cost"),
  };
}

export function useNeighborhoods() {
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>(() => [...seedNeighborhoods]);

  useEffect(() => {
    let cancelled = false;

    const loadNeighborhoods = async () => {
      const { data, error } = await supabase.from("neighborhoods").select("*");

      if (cancelled) return;

      if (error) {
        console.error("Failed to load neighborhoods from Supabase", error);
        return;
      }

      const rows = (data ?? []).map((row) => normalizeNeighborhood(row as NeighborhoodRow)).filter((row): row is Neighborhood => row !== null);

      if (rows.length === 0) {
        console.warn("Supabase returned no neighborhoods; keeping the seeded fallback data for now.");
        return;
      }

      setNeighborhoods(rows);
    };

    void loadNeighborhoods();

    return () => {
      cancelled = true;
    };
  }, []);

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

type EmployerRow = {
  id?: string;
  name?: string;
  sector?: Employer["sector"];
  location?: string;
  contact?: string;
  createdByAgencyId?: string;
};

function normalizeEmployer(row: EmployerRow): Employer | null {
  if (!row.id || !row.name || !row.sector || !row.location || !row.contact || !row.createdByAgencyId) return null;
  return {
    id: row.id,
    name: row.name,
    sector: row.sector,
    location: row.location,
    contact: row.contact,
    createdByAgencyId: row.createdByAgencyId,
  };
}

type JobListingRow = {
  id?: string;
  title?: string;
  sector?: JobListing["sector"];
  wage?: number | string | null;
  neighborhoodId?: string;
  neighborhood_id?: string;
  employerId?: string;
  employer_id?: string;
  vettedStatus?: JobListing["vettedStatus"];
  vetted_status?: JobListing["vettedStatus"];
  description?: string | null;
};

function readJobListingId(row: JobListingRow, camelKey: "neighborhoodId" | "employerId", snakeKey: "neighborhood_id" | "employer_id") {
  return row[camelKey] ?? row[snakeKey] ?? "";
}

function normalizeJobListing(row: JobListingRow): JobListing | null {
  if (!row.id || !row.title || !row.sector) return null;
  return {
    id: row.id,
    title: row.title,
    sector: row.sector,
    wage: Number(row.wage ?? 0),
    neighborhoodId: readJobListingId(row, "neighborhoodId", "neighborhood_id"),
    employerId: readJobListingId(row, "employerId", "employer_id"),
    vettedStatus: row.vettedStatus ?? row.vetted_status ?? "pending",
    description: row.description ?? "",
  };
}

function toJobListingRow(jobListing: Omit<JobListing, "id"> & { id: string }): Record<string, unknown> {
  return {
    id: jobListing.id,
    title: jobListing.title,
    sector: jobListing.sector,
    wage: jobListing.wage,
    neighborhood_id: jobListing.neighborhoodId,
    employer_id: jobListing.employerId,
    vetted_status: jobListing.vettedStatus,
    description: jobListing.description,
  };
}

type PlacementRow = {
  id?: string;
  workerId?: string;
  worker_id?: string;
  jobListingId?: string;
  job_listing_id?: string;
  status?: Placement["status"];
  placementDate?: string;
  placement_date?: string;
  riskFlag?: Placement["riskFlag"];
  risk_flag?: Placement["riskFlag"];
};

function normalizePlacement(row: PlacementRow): Placement | null {
  if (!row.id || !row.workerId && !row.worker_id || !row.jobListingId && !row.job_listing_id || !row.status || !row.placementDate && !row.placement_date || !row.riskFlag && !row.risk_flag) return null;
  return {
    id: row.id,
    workerId: row.workerId ?? row.worker_id ?? "",
    jobListingId: row.jobListingId ?? row.job_listing_id ?? "",
    status: row.status,
    placementDate: row.placementDate ?? row.placement_date ?? "",
    riskFlag: row.riskFlag ?? row.risk_flag ?? "medium",
  };
}

function toPlacementRow(placement: Placement): Record<string, unknown> {
  return {
    id: placement.id,
    worker_id: placement.workerId,
    job_listing_id: placement.jobListingId,
    status: placement.status,
    placement_date: placement.placementDate,
    risk_flag: placement.riskFlag,
  };
}

type ReviewRow = {
  id?: string;
  workerId?: string;
  worker_id?: string;
  employerId?: string;
  employer_id?: string;
  rating?: number | string | null;
  comment?: string | null;
  createdAt?: string;
  created_at?: string;
};

function normalizeReview(row: ReviewRow): Review | null {
  if (!row.id || !row.workerId && !row.worker_id || !row.employerId && !row.employer_id || row.rating == null) return null;
  return {
    id: row.id,
    workerId: row.workerId ?? row.worker_id ?? "",
    employerId: row.employerId ?? row.employer_id ?? "",
    rating: Number(row.rating),
    comment: row.comment ?? "",
    createdAt: row.createdAt ?? row.created_at ?? "",
  };
}

function toReviewRow(review: Review): Record<string, unknown> {
  return {
    id: review.id,
    worker_id: review.workerId,
    employer_id: review.employerId,
    rating: review.rating,
    comment: review.comment,
    created_at: review.createdAt,
  };
}

export function useEmployers() {
  const [employers, setEmployers] = useState<Employer[]>(() => [...seedEmployers]);

  useEffect(() => {
    let cancelled = false;

    const loadEmployers = async () => {
      const { data, error } = await supabase.from("employers").select("*");

      if (cancelled) return;

      if (error) {
        console.error("Failed to load employers from Supabase", error);
        return;
      }

      const rows = (data ?? []).map((row) => normalizeEmployer(row as EmployerRow)).filter((row): row is Employer => row !== null);

      if (rows.length === 0) {
        console.warn("Supabase returned no employers; keeping the seeded fallback data for now.");
        return;
      }

      setEmployers(rows);
    };

    void loadEmployers();

    return () => {
      cancelled = true;
    };
  }, []);

  const persistEmployer = async (employer: Employer, mode: "create" | "update") => {
    const query = mode === "create" ? supabase.from("employers").insert(employer).select().single() : supabase.from("employers").update(employer).eq("id", employer.id).select().single();
    const { data, error } = await query;

    if (error) {
      console.error(`Failed to ${mode} employer in Supabase`, error);
      return null;
    }

    return normalizeEmployer(data as EmployerRow);
  };

  return {
    employers,
    getById: (id: string) => employers.find((e) => e.id === id),
    create: async (e: Omit<Employer, "id">) => {
      const employer = { ...e, id: uid("e") };
      const saved = await persistEmployer(employer, "create");
      if (!saved) return;
      setEmployers((prev) => [...prev, saved]);
    },
    update: async (e: Employer) => {
      const saved = await persistEmployer(e, "update");
      if (!saved) return;
      setEmployers((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
    },
  };
}

export function useJobListings() {
  const [jobListings, setJobListings] = useState<JobListing[]>(() => [...seedJobListings]);

  useEffect(() => {
    let cancelled = false;

    const loadJobListings = async () => {
      const { data, error } = await supabase.from("job_listings").select("*");

      if (cancelled) return;

      if (error) {
        console.error("Failed to load job listings from Supabase", error);
        return;
      }

      const rows = (data ?? []).map((row) => normalizeJobListing(row as JobListingRow)).filter((row): row is JobListing => row !== null);

      if (rows.length === 0) {
        console.warn("Supabase returned no job listings; keeping the seeded fallback data for now.");
        return;
      }

      setJobListings(rows);
    };

    void loadJobListings();

    return () => {
      cancelled = true;
    };
  }, []);

  const persistJobListing = async (jobListing: JobListing, mode: "create" | "update") => {
    const payload = toJobListingRow(jobListing);
    const query = mode === "create" ? supabase.from("job_listings").insert(payload).select().single() : supabase.from("job_listings").update(payload).eq("id", jobListing.id).select().single();
    const { data, error } = await query;

    if (error) {
      console.error(`Failed to ${mode} job listing in Supabase`, error);
      return null;
    }

    return normalizeJobListing(data as JobListingRow);
  };

  return {
    jobListings,
    getById: (id: string) => jobListings.find((j) => j.id === id),
    create: async (j: Omit<JobListing, "id">) => {
      const jobListing = { ...j, id: uid("j") };
      const saved = await persistJobListing(jobListing, "create");
      if (!saved) return;
      setJobListings((prev) => [...prev, saved]);
    },
    update: async (j: JobListing) => {
      const saved = await persistJobListing(j, "update");
      if (!saved) return;
      setJobListings((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
    },
  };
}

export function usePlacements() {
  const { setUsers } = useStore();
  const [placements, setPlacements] = useState<Placement[]>(() => [...seedPlacements]);

  useEffect(() => {
    let cancelled = false;

    const loadPlacements = async () => {
      const { data, error } = await supabase.from("placements").select("*");

      if (cancelled) return;

      if (error) {
        console.error("Failed to load placements from Supabase", error);
        return;
      }

      const rows = (data ?? [])
        .map((row) => normalizePlacement(row as PlacementRow))
        .filter((row): row is Placement => row !== null);

      if (rows.length === 0) {
        console.warn("Supabase returned no placements; keeping the seeded fallback data for now.");
        return;
      }

      setPlacements(rows);
    };

    void loadPlacements();

    return () => {
      cancelled = true;
    };
  }, []);

  const persistPlacement = async (placement: Placement, mode: "create" | "update") => {
    const payload = toPlacementRow(placement);
    const query = mode === "create" ? supabase.from("placements").insert(payload).select().single() : supabase.from("placements").update(payload).eq("id", placement.id).select().single();
    const { data, error } = await query;

    if (error) {
      console.error(`Failed to ${mode} placement in Supabase`, error);
      return null;
    }

    return normalizePlacement(data as PlacementRow);
  };

  return {
    placements,
    create: async (p: Omit<Placement, "id">) => {
      const placement = { ...p, id: uid("p") };
      const saved = await persistPlacement(placement, "create");
      if (!saved) return;
      setPlacements((prev) => [saved, ...prev]);
      setUsers((prev) => prev.map((u) => (u.id === saved.workerId ? { ...u, pipelineStatus: "placed" } : u)));
    },
    /** Worker applies to a job: records an "applied" placement without changing pipeline status. */
    apply: async (workerId: string, jobListingId: string, riskFlag: Placement["riskFlag"]) => {
      const placement: Placement = {
        id: uid("p"),
        workerId,
        jobListingId,
        status: "applied",
        placementDate: new Date().toISOString().slice(0, 10),
        riskFlag,
      };
      const saved = await persistPlacement(placement, "create");
      if (!saved) return;
      setPlacements((prev) => [saved, ...prev]);
    },
    updateStatus: async (id: string, status: Placement["status"]) => {
      const current = placements.find((x) => x.id === id);
      if (!current) return;
      const saved = await persistPlacement({ ...current, status }, "update");
      if (!saved) return;
      setPlacements((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
    },
  };
}

export function useReviews() {
  const [reviews, setReviews] = useState<Review[]>(() => [...seedReviews]);

  useEffect(() => {
    let cancelled = false;

    const loadReviews = async () => {
      const { data, error } = await supabase.from("reviews").select("*");

      if (cancelled) return;

      if (error) {
        console.error("Failed to load reviews from Supabase", error);
        return;
      }

      const rows = (data ?? []).map((row) => normalizeReview(row as ReviewRow)).filter((row): row is Review => row !== null);

      if (rows.length === 0) {
        console.warn("Supabase returned no reviews; keeping the seeded fallback data for now.");
        return;
      }

      setReviews(rows);
    };

    void loadReviews();

    return () => {
      cancelled = true;
    };
  }, []);

  const persistReview = async (review: Review) => {
    const { data, error } = await supabase.from("reviews").insert(toReviewRow(review)).select().single();

    if (error) {
      console.error("Failed to create review in Supabase", error);
      return null;
    }

    return normalizeReview(data as ReviewRow);
  };

  return {
    reviews,
    forEmployer: (employerId: string) => reviews.filter((r) => r.employerId === employerId),
    create: async (r: Omit<Review, "id" | "createdAt">) => {
      const review: Review = { ...r, id: uid("r"), createdAt: new Date().toISOString().slice(0, 10) };
      const saved = await persistReview(review);
      if (!saved) return;
      setReviews((prev) => [saved, ...prev]);
    },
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

/** Update the authenticated user's own Supabase profile. */
export function useProfile() {
  const { session, setSession } = useStore();
  return {
    user: session,
    save: async (patch: Partial<Pick<User, "name" | "phone" | "neighborhoodId" | "landmark">>) => {
      if (!session) throw new Error("You must be signed in to update your profile.");

      const { data, error } = await supabase
        .from("profiles")
        .update({
          ...(patch.name !== undefined ? { full_name: patch.name } : {}),
          ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
          ...(patch.neighborhoodId !== undefined ? { neighborhood_id: patch.neighborhoodId } : {}),
          ...(patch.landmark !== undefined ? { landmark: patch.landmark } : {}),
        })
        .eq("id", session.id)
        .select("*")
        .single();

      if (error) throw error;
      if (data.id !== session.id) {
        throw new Error("The updated profile does not match the signed-in user.");
      }

      const updatedUser = profileToUser(data as ProfileRow);
      setSession(updatedUser);
      return updatedUser;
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
