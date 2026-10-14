// Service layer. UI only talks to these hooks; swap internals for real API calls later.
import { useEffect, useState } from "react";
import { useStore, uid } from "@/lib/store";
import { profileToUser, type ProfileRow } from "@/lib/auth-profile";
import {
  employers as seedEmployers,
  neighborhoods as seedNeighborhoods,
  reviews as seedReviews,
  type Employer,
  type JobListing,
  type Neighborhood,
  type Placement,
  type Review,
  type Role,
  type User,
} from "@/data/mock";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import { isValidNepalMobile, NEPAL_MOBILE_HINT } from "@/lib/phone";

export const npr = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;
export const trainingFeeLabel = (fee: number) =>
  fee === 0 ? "Free" : `Rs ${fee.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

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
  const { session, role, authLoading, profileError, logout, login } = useStore();
  return { session, role, authLoading, profileError, logout, login };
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
      throw new Error(
        "Signed in, but no matching profile was found. Apply the Supabase profiles migration.",
      );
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

function readNumber(
  row: NeighborhoodRow,
  camelKey: "avgRent" | "avgFoodCost" | "avgTransportCost",
  snakeKey: "avg_rent" | "avg_food_cost" | "avg_transport_cost",
) {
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

      const rows = (data ?? [])
        .map((row) => normalizeNeighborhood(row as NeighborhoodRow))
        .filter((row): row is Neighborhood => row !== null);

      if (rows.length === 0) {
        console.warn(
          "Supabase returned no neighborhoods; keeping the seeded fallback data for now.",
        );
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
  created_by_agency?: string;
};

function normalizeEmployer(row: EmployerRow): Employer | null {
  const createdByAgencyId = row.createdByAgencyId ?? row.created_by_agency;
  if (!row.id || !row.name || !row.sector || !row.location || !row.contact || !createdByAgencyId)
    return null;
  return {
    id: row.id,
    name: row.name,
    sector: row.sector,
    location: row.location,
    contact: row.contact,
    createdByAgencyId,
  };
}

function toEmployerRow(employer: Employer): Record<string, unknown> {
  return {
    id: employer.id,
    name: employer.name,
    sector: employer.sector,
    location: employer.location,
    contact: employer.contact,
    created_by_agency: employer.createdByAgencyId,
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

function readJobListingId(
  row: JobListingRow,
  camelKey: "neighborhoodId" | "employerId",
  snakeKey: "neighborhood_id" | "employer_id",
) {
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

function toJobListingRow(
  jobListing: Omit<JobListing, "id"> & { id: string },
): Record<string, unknown> {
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
  if (
    !row.id ||
    (!row.workerId && !row.worker_id) ||
    (!row.jobListingId && !row.job_listing_id) ||
    !row.status ||
    (!row.placementDate && !row.placement_date) ||
    (!row.riskFlag && !row.risk_flag)
  )
    return null;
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
  if (
    !row.id ||
    (!row.workerId && !row.worker_id) ||
    (!row.employerId && !row.employer_id) ||
    row.rating == null
  )
    return null;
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
  const { authLoading } = useStore();
  const [employers, setEmployers] = useState<Employer[]>(() => [...seedEmployers]);

  useEffect(() => {
    if (authLoading) return;
    if (!isSupabaseConfigured()) return;
    let cancelled = false;

    const loadEmployers = async () => {
      const { data, error } = await supabase.from("employers").select("*");

      if (cancelled) return;

      if (error) {
        console.error("Failed to load employers from Supabase", error);
        return;
      }

      const rows = (data ?? [])
        .map((row) => normalizeEmployer(row as EmployerRow))
        .filter((row): row is Employer => row !== null);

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
  }, [authLoading]);

  const persistEmployer = async (employer: Employer, mode: "create" | "update") => {
    const payload = toEmployerRow(employer);
    const query =
      mode === "create"
        ? supabase.from("employers").insert(payload).select().single()
        : supabase.from("employers").update(payload).eq("id", employer.id).select().single();
    const { data, error } = await query;

    if (error) {
      console.error(`Failed to ${mode} employer in Supabase`, error);
      throw error;
    }

    const saved = normalizeEmployer(data as EmployerRow);
    if (!saved) throw new Error("Supabase returned an employer with missing required fields.");
    return saved;
  };

  return {
    employers,
    getById: (id: string) => employers.find((e) => e.id === id),
    create: async (e: Omit<Employer, "id">) => {
      const employer = { ...e, id: crypto.randomUUID() };
      const saved = await persistEmployer(employer, "create");
      setEmployers((prev) => [...prev, saved]);
    },
    update: async (e: Employer) => {
      const saved = await persistEmployer(e, "update");
      setEmployers((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
    },
  };
}

export function useJobListings() {
  const { authLoading } = useStore();
  const [jobListings, setJobListings] = useState<JobListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;

    const loadJobListings = async () => {
      const { data, error } = await supabase.from("job_listings").select("*");

      if (cancelled) return;

      if (error) {
        console.error("Failed to load job listings from Supabase", error);
        setError(error.message);
        setJobListings([]);
        setLoading(false);
        return;
      }

      const rows = (data ?? [])
        .map((row) => normalizeJobListing(row as JobListingRow))
        .filter((row): row is JobListing => row !== null);
      setJobListings(rows);
      setError(null);
      setLoading(false);
    };

    void loadJobListings();

    return () => {
      cancelled = true;
    };
  }, [authLoading]);

  const persistJobListing = async (jobListing: JobListing, mode: "create" | "update") => {
    const payload = toJobListingRow(jobListing);
    const query =
      mode === "create"
        ? supabase.from("job_listings").insert(payload).select().single()
        : supabase.from("job_listings").update(payload).eq("id", jobListing.id).select().single();
    const { data, error } = await query;

    if (error) {
      console.error(`Failed to ${mode} job listing in Supabase`, error);
      throw error;
    }

    const saved = normalizeJobListing(data as JobListingRow);
    if (!saved) throw new Error("Supabase returned a job listing with missing required fields.");
    return saved;
  };

  return {
    jobListings,
    loading,
    error,
    getById: (id: string) => jobListings.find((j) => j.id === id),
    create: async (j: Omit<JobListing, "id">) => {
      const jobListing = { ...j, id: crypto.randomUUID() };
      const saved = await persistJobListing(jobListing, "create");
      setJobListings((prev) => [...prev, saved]);
    },
    update: async (j: JobListing) => {
      const saved = await persistJobListing(j, "update");
      setJobListings((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
    },
  };
}

export function usePlacements() {
  const { placements, setPlacements, setUsers } = useStore();

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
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
  }, [setPlacements]);

  const persistPlacement = async (placement: Placement, mode: "create" | "update") => {
    if (!isSupabaseConfigured()) return placement;
    const payload = toPlacementRow(placement);
    const query =
      mode === "create"
        ? supabase.from("placements").insert(payload).select().single()
        : supabase.from("placements").update(payload).eq("id", placement.id).select().single();
    const { data, error } = await query;

    if (error) {
      console.error(`Failed to ${mode} placement in Supabase`, error);
      throw error;
    }

    const saved = normalizePlacement(data as PlacementRow);
    if (!saved) throw new Error("Supabase returned a placement with missing required fields.");
    return saved;
  };

  return {
    placements,
    create: async (p: Omit<Placement, "id">) => {
      const placement = { ...p, id: crypto.randomUUID() };
      const saved = await persistPlacement(placement, "create");
      setPlacements((prev) => [saved, ...prev]);
      setUsers((prev) =>
        prev.map((u) => (u.id === saved.workerId ? { ...u, pipelineStatus: "placed" } : u)),
      );
    },
    updateStatus: async (id: string, status: Placement["status"]) => {
      const current = placements.find((x) => x.id === id);
      if (!current) return;
      const saved = await persistPlacement({ ...current, status }, "update");
      setPlacements((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
    },
  };
}

export function useReviews() {
  const [reviews, setReviews] = useState<Review[]>(() => [...seedReviews]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let cancelled = false;

    const loadReviews = async () => {
      const { data, error } = await supabase.from("reviews").select("*");

      if (cancelled) return;

      if (error) {
        console.error("Failed to load reviews from Supabase", error);
        return;
      }

      const rows = (data ?? [])
        .map((row) => normalizeReview(row as ReviewRow))
        .filter((row): row is Review => row !== null);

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
    if (!isSupabaseConfigured()) return review;

    const { data, error } = await supabase
      .from("reviews")
      .insert(toReviewRow(review))
      .select()
      .single();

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
      const review: Review = {
        ...r,
        id: uid("r"),
        createdAt: new Date().toISOString().slice(0, 10),
      };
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

export type ApplicationStatus = "pending" | "accepted" | "rejected" | "on_hold";

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  on_hold: "On Hold",
};

export interface JobApplication {
  id: string;
  workerId: string;
  workerName: string;
  workerPhone: string;
  workerEmail: string;
  jobId: string;
  jobTitle: string;
  employerName: string;
  jobLocation: string;
  wage: number | null;
  agencyId: string;
  status: ApplicationStatus;
  createdAt: string;
}

type ApplicationRow = {
  id?: string;
  worker_id?: string;
  job_id?: string;
  agency_id?: string;
  status?: ApplicationStatus;
  created_at?: string;
};

type ApplicantProfileRow = {
  id: string;
  full_name?: string | null;
  phone?: string | null;
  email?: string | null;
};

async function loadApplications(user: User, role: Role): Promise<JobApplication[]> {
  const { data, error } = await supabase
    .from("applications")
    .select("*")
    .eq(role === "worker" ? "worker_id" : "agency_id", user.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  const rows = (data ?? []) as ApplicationRow[];
  const validRows = rows.filter(
    (
      row,
    ): row is ApplicationRow &
      Required<
        Pick<ApplicationRow, "id" | "worker_id" | "job_id" | "agency_id" | "status" | "created_at">
      > =>
      !!row.id &&
      !!row.worker_id &&
      !!row.job_id &&
      !!row.agency_id &&
      !!row.status &&
      !!row.created_at,
  );
  if (validRows.length !== rows.length) {
    throw new Error("Supabase returned an application with missing required details.");
  }

  const workerIds = [...new Set(validRows.map((row) => row.worker_id))];
  const jobIds = [...new Set(validRows.map((row) => row.job_id))];
  let profiles: ApplicantProfileRow[] = [];
  if (role === "agency_staff") {
    const result = await supabase
      .from("profiles")
      .select("id, full_name, phone, email")
      .in("id", workerIds);
    if (result.error) throw result.error;
    profiles = (result.data ?? []) as ApplicantProfileRow[];
  }

  const jobsResult = jobIds.length
    ? await supabase.from("job_listings").select("*").in("id", jobIds)
    : { data: [], error: null };
  if (jobsResult.error) throw jobsResult.error;
  const jobs = (jobsResult.data ?? [])
    .map((row) => normalizeJobListing(row as JobListingRow))
    .filter((row): row is JobListing => row !== null);

  const employerIds = [...new Set(jobs.map((job) => job.employerId).filter(Boolean))];
  const employersResult = employerIds.length
    ? await supabase.from("employers").select("*").in("id", employerIds)
    : { data: [], error: null };
  if (employersResult.error) throw employersResult.error;
  const employerNames = new Map(
    (employersResult.data ?? []).map((row) => {
      const employer = row as { id?: string; name?: string };
      return [employer.id ?? "", employer.name ?? ""];
    }),
  );
  const neighborhoodIds = [...new Set(jobs.map((job) => job.neighborhoodId).filter(Boolean))];
  const neighborhoodsResult = neighborhoodIds.length
    ? await supabase.from("neighborhoods").select("id, name").in("id", neighborhoodIds)
    : { data: [], error: null };
  if (neighborhoodsResult.error) throw neighborhoodsResult.error;
  const neighborhoodNames = new Map(
    (neighborhoodsResult.data ?? []).map((row) => [row.id as string, row.name as string]),
  );
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const jobById = new Map(jobs.map((job) => [job.id, job]));

  return validRows.map((row) => {
    const job = jobById.get(row.job_id);
    const profile = profileById.get(row.worker_id);
    const status = row.status;
    if (!["pending", "accepted", "rejected", "on_hold"].includes(status)) {
      throw new Error(`Supabase returned an unsupported application status: ${status}`);
    }

    return {
      id: row.id,
      workerId: row.worker_id,
      workerName:
        role === "worker" ? user.name : (profile?.full_name ?? "Worker profile unavailable"),
      workerPhone: role === "worker" ? (user.phone ?? "") : (profile?.phone ?? ""),
      workerEmail: role === "worker" ? (user.email ?? "") : (profile?.email ?? ""),
      jobId: row.job_id,
      jobTitle: job?.title ?? "Job details unavailable",
      employerName: job ? (employerNames.get(job.employerId) ?? "") : "",
      jobLocation: job ? (neighborhoodNames.get(job.neighborhoodId) ?? job.neighborhoodId) : "",
      wage: job?.wage ?? null,
      agencyId: row.agency_id,
      status,
      createdAt: row.created_at,
    };
  });
}

export function useApplications() {
  const { session, role } = useStore();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!session) {
      setApplications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    void loadApplications(session, role).then(
      (records) => {
        if (cancelled) return;
        setApplications(records);
        setLoading(false);
      },
      (reason: unknown) => {
        if (cancelled) return;
        console.error("Failed to load applications from Supabase", reason);
        setError(reason instanceof Error ? reason.message : "Could not load applications.");
        setLoading(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [role, session]);

  return {
    applications,
    loading,
    error,
    apply: async (jobId: string) => {
      if (!session || role !== "worker") throw new Error("Sign in as a worker to apply for a job.");

      const { error: insertError } = await supabase
        .from("applications")
        .insert({ worker_id: session.id, job_id: jobId });

      if (insertError) {
        if (insertError.code === "23505") {
          throw new Error("You have already applied for this job.");
        }
        console.error("Failed to submit job application to Supabase", insertError);
        throw new Error(insertError.message);
      }

      setApplications(await loadApplications(session, role));
    },
    updateStatus: async (applicationId: string, status: ApplicationStatus) => {
      if (!session || role !== "agency_staff")
        throw new Error("Sign in as an agency to manage applications.");

      const { error: updateError } = await supabase
        .from("applications")
        .update({ status })
        .eq("id", applicationId)
        .eq("agency_id", session.id)
        .select("id")
        .single();

      if (updateError) {
        console.error("Failed to update application status in Supabase", updateError);
        throw new Error(updateError.message);
      }

      setApplications(await loadApplications(session, role));
    },
  };
}

export type TrainingApplicationStatus = "pending" | "accepted" | "rejected";

export interface TrainingProgram {
  id: string;
  ownerAgencyId: string;
  title: string;
  description: string;
  duration: string;
  deliveryMode: "in_person" | "online";
  location: string;
  instructorProvider: string;
  startDate: string;
  capacity: number;
  seatsFilled: number;
  fee: number;
}

export interface TrainingApplication {
  id: string;
  trainingId: string;
  workerId: string;
  workerName: string;
  workerPhone: string;
  workerEmail: string;
  status: TrainingApplicationStatus;
  createdAt: string;
}

type TrainingProgramRow = {
  id?: string;
  owner_agency_id?: string;
  title?: string;
  description?: string | null;
  duration?: string;
  delivery_mode?: "in_person" | "online";
  location?: string;
  instructor_provider?: string;
  start_date?: string;
  capacity?: number | string;
  seats_filled?: number | string;
  fee?: number | string;
};

type TrainingApplicationRow = {
  id?: string;
  training_id?: string;
  worker_id?: string;
  status?: TrainingApplicationStatus;
  created_at?: string;
};

type TrainingApplicantProfileRow = {
  id: string;
  full_name?: string | null;
  phone?: string | null;
  email?: string | null;
};

type TrainingSupabaseError = {
  code?: string;
  message: string;
  status?: number;
};

function trainingErrorMessage(error: TrainingSupabaseError): string {
  const missingTrainingTable =
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    (error.status === 404 && /training_(programs|applications)/i.test(error.message)) ||
    /training_(programs|applications).*(schema cache|does not exist|not found)/i.test(
      error.message,
    );

  if (missingTrainingTable) {
    return "Training tables are missing from this Supabase project. Apply supabase/migrations/20261007150000_training_programs.sql in the Supabase SQL Editor, then reload this page.";
  }

  return error.message;
}

function normalizeTrainingProgram(row: TrainingProgramRow): TrainingProgram | null {
  const capacity = Number(row.capacity);
  const seatsFilled = Number(row.seats_filled);
  const fee = Number(row.fee);
  if (
    !row.id ||
    !row.owner_agency_id ||
    !row.title ||
    !row.duration ||
    (row.delivery_mode !== "in_person" && row.delivery_mode !== "online") ||
    !row.instructor_provider ||
    !row.start_date ||
    !Number.isInteger(capacity) ||
    capacity < 1 ||
    !Number.isInteger(seatsFilled) ||
    seatsFilled < 0 ||
    !Number.isFinite(fee) ||
    fee < 0
  ) {
    return null;
  }

  return {
    id: row.id,
    ownerAgencyId: row.owner_agency_id,
    title: row.title,
    description: row.description ?? "",
    duration: row.duration,
    deliveryMode: row.delivery_mode,
    location: row.location ?? "",
    instructorProvider: row.instructor_provider,
    startDate: row.start_date,
    capacity,
    seatsFilled,
    fee,
  };
}

async function loadTrainingData(
  user: User,
  role: Role,
): Promise<{
  programs: TrainingProgram[];
  applications: TrainingApplication[];
}> {
  const [programsResult, applicationsResult] = await Promise.all([
    supabase.from("training_programs").select("*").order("start_date", { ascending: true }),
    supabase.from("training_applications").select("*").order("created_at", { ascending: false }),
  ]);
  if (programsResult.error) throw new Error(trainingErrorMessage(programsResult.error));
  if (applicationsResult.error) throw new Error(trainingErrorMessage(applicationsResult.error));

  const programRows = programsResult.data ?? [];
  const programs = programRows
    .map((row) => normalizeTrainingProgram(row as TrainingProgramRow))
    .filter((row): row is TrainingProgram => row !== null);
  if (programs.length !== programRows.length) {
    throw new Error("Supabase returned a training program with missing or invalid details.");
  }
  const rows = (applicationsResult.data ?? []) as TrainingApplicationRow[];
  const validRows = rows.filter(
    (
      row,
    ): row is TrainingApplicationRow &
      Required<
        Pick<TrainingApplicationRow, "id" | "training_id" | "worker_id" | "status" | "created_at">
      > => !!row.id && !!row.training_id && !!row.worker_id && !!row.status && !!row.created_at,
  );
  if (validRows.length !== rows.length) {
    throw new Error("Supabase returned a training application with missing required details.");
  }

  const profilesResult =
    role === "agency_staff" && validRows.length
      ? await supabase
          .from("profiles")
          .select("id, full_name, phone, email")
          .in("id", [...new Set(validRows.map((row) => row.worker_id))])
      : { data: [], error: null };
  if (profilesResult.error) throw profilesResult.error;
  const profiles = new Map(
    ((profilesResult.data ?? []) as TrainingApplicantProfileRow[]).map((profile) => [
      profile.id,
      profile,
    ]),
  );

  const applications = validRows.map((row) => {
    if (!["pending", "accepted", "rejected"].includes(row.status)) {
      throw new Error(
        `Supabase returned an unsupported training application status: ${row.status}`,
      );
    }
    const profile = profiles.get(row.worker_id);
    return {
      id: row.id,
      trainingId: row.training_id,
      workerId: row.worker_id,
      workerName:
        role === "worker" ? user.name : (profile?.full_name ?? "Worker profile unavailable"),
      workerPhone: role === "worker" ? (user.phone ?? "") : (profile?.phone ?? ""),
      workerEmail: role === "worker" ? (user.email ?? "") : (profile?.email ?? ""),
      status: row.status,
      createdAt: row.created_at,
    };
  });

  return { programs, applications };
}

function toTrainingProgramRow(
  program: Omit<TrainingProgram, "id" | "ownerAgencyId" | "seatsFilled">,
) {
  return {
    title: program.title.trim(),
    description: program.description.trim(),
    duration: program.duration.trim(),
    delivery_mode: program.deliveryMode,
    location: program.deliveryMode === "online" ? "" : program.location.trim(),
    instructor_provider: program.instructorProvider.trim(),
    start_date: program.startDate,
    capacity: program.capacity,
    fee: program.fee,
  };
}

export function useTrainingPrograms() {
  const { session, role } = useStore();
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [applications, setApplications] = useState<TrainingApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    if (!session) throw new Error("Sign in to view training programs.");
    const result = await loadTrainingData(session, role);
    setPrograms(result.programs);
    setApplications(result.applications);
    setError(null);
  };

  useEffect(() => {
    let cancelled = false;
    if (!session) {
      setPrograms([]);
      setApplications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    void loadTrainingData(session, role).then(
      (result) => {
        if (cancelled) return;
        setPrograms(result.programs);
        setApplications(result.applications);
        setLoading(false);
      },
      (reason: unknown) => {
        if (cancelled) return;
        console.error("Failed to load training programs from Supabase", reason);
        setError(reason instanceof Error ? reason.message : "Could not load training programs.");
        setLoading(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [role, session]);

  return {
    programs,
    applications,
    loading,
    error,
    create: async (program: Omit<TrainingProgram, "id" | "ownerAgencyId" | "seatsFilled">) => {
      if (!session || role !== "agency_staff")
        throw new Error("Sign in as an agency to create a training program.");
      const { data, error: insertError } = await supabase
        .from("training_programs")
        .insert(toTrainingProgramRow(program))
        .select("*")
        .single();
      if (insertError) {
        console.error("Failed to create training program in Supabase", insertError);
        throw new Error(trainingErrorMessage(insertError));
      }
      const saved = normalizeTrainingProgram(data as TrainingProgramRow);
      if (!saved)
        throw new Error("Supabase saved a training program with missing or invalid details.");
      setPrograms((current) =>
        [...current, saved].sort((a, b) => a.startDate.localeCompare(b.startDate)),
      );
    },
    update: async (program: TrainingProgram) => {
      if (!session || role !== "agency_staff")
        throw new Error("Sign in as an agency to update a training program.");
      const { error: updateError } = await supabase
        .from("training_programs")
        .update(toTrainingProgramRow(program))
        .eq("id", program.id)
        .select("id")
        .single();
      if (updateError) {
        console.error("Failed to update training program in Supabase", updateError);
        throw new Error(trainingErrorMessage(updateError));
      }
      await refresh();
    },
    remove: async (programId: string) => {
      if (!session || role !== "agency_staff")
        throw new Error("Sign in as an agency to remove a training program.");
      const { error: deleteError } = await supabase
        .from("training_programs")
        .delete()
        .eq("id", programId)
        .select("id")
        .single();
      if (deleteError) {
        console.error("Failed to delete training program from Supabase", deleteError);
        throw new Error(trainingErrorMessage(deleteError));
      }
      await refresh();
    },
    apply: async (trainingId: string) => {
      if (!session || role !== "worker")
        throw new Error("Sign in as a worker to apply for a training program.");
      const { error: insertError } = await supabase
        .from("training_applications")
        .insert({ training_id: trainingId, worker_id: session.id });
      if (insertError) {
        if (insertError.code === "23505") {
          throw new Error("You have already applied for this training program.");
        }
        console.error("Failed to apply for training program in Supabase", insertError);
        throw new Error(trainingErrorMessage(insertError));
      }
      await refresh();
    },
    updateApplicationStatus: async (applicationId: string, status: TrainingApplicationStatus) => {
      if (!session || role !== "agency_staff")
        throw new Error("Sign in as an agency to manage training applications.");
      const { error: updateError } = await supabase
        .from("training_applications")
        .update({ status })
        .eq("id", applicationId)
        .select("id")
        .single();
      if (updateError) {
        console.error("Failed to update training application in Supabase", updateError);
        throw new Error(trainingErrorMessage(updateError));
      }
      await refresh();
    },
  };
}

/** Update the authenticated user's own Supabase profile. */
export function useProfile() {
  const { session, setSession } = useStore();
  return {
    user: session,
    save: async (patch: Partial<Pick<User, "name" | "phone" | "neighborhoodId" | "landmark">>) => {
      if (!session) throw new Error("You must be signed in to update your profile.");
      if (patch.phone?.trim() && !isValidNepalMobile(patch.phone)) {
        throw new Error(NEPAL_MOBILE_HINT);
      }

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

export function useNotifications() {
  const { session, role } = useStore();
  const [items, setItems] = useState<
    Array<{ id: string; text: string; status: ApplicationStatus; readAt: string | null }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!session || role !== "worker") {
      setItems([]);
      return;
    }

    void supabase
      .from("notifications")
      .select("id, status, message, read_at")
      .eq("worker_id", session.id)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data, error: queryError }) => {
        if (cancelled) return;
        if (queryError) {
          console.error("Failed to load notifications from Supabase", queryError);
          setError(queryError.message);
          return;
        }
        setError(null);
        setItems(
          (data ?? []).map((row) => ({
            id: row.id,
            text: row.message,
            status: row.status as ApplicationStatus,
            readAt: row.read_at,
          })),
        );
      });

    return () => {
      cancelled = true;
    };
  }, [role, session]);

  const unread = items.filter((item) => !item.readAt).length;
  return {
    items,
    unread,
    error,
    markAllRead: async () => {
      const unreadIds = items.filter((item) => !item.readAt).map((item) => item.id);
      if (!unreadIds.length) return;

      const { error: updateError } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .in("id", unreadIds)
        .eq("worker_id", session?.id ?? "");
      if (updateError) {
        console.error("Failed to mark notifications read in Supabase", updateError);
        throw updateError;
      }

      const readAt = new Date().toISOString();
      setItems((current) =>
        current.map((item) => (unreadIds.includes(item.id) ? { ...item, readAt } : item)),
      );
    },
  };
}
