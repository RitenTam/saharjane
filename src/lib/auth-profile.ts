import type { Role, User } from "@/data/mock";

export interface ProfileRow {
  id: string;
  email: string | null;
  full_name: string;
  phone: string | null;
  role: Role;
  neighborhood_id: string | null;
  landmark: string | null;
}

export function profileToUser(profile: ProfileRow): User {
  return {
    id: profile.id,
    name: profile.full_name,
    role: profile.role,
    ...(profile.email ? { email: profile.email } : {}),
    ...(profile.phone ? { phone: profile.phone } : {}),
    ...(profile.neighborhood_id ? { neighborhoodId: profile.neighborhood_id } : {}),
    ...(profile.landmark ? { landmark: profile.landmark } : {}),
  };
}
