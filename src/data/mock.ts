// Mock seed data. Shapes mirror future database tables.
export type Role = "worker" | "agency_staff";
export type Sector = "hospitality" | "construction" | "retail";
export const SECTORS: Sector[] = ["hospitality", "construction", "retail"];

export interface User {
  id: string;
  name: string;
  role: Role;
  pipelineStatus?: "applied" | "placed" | "active" | "exited";
  district?: string;
  phone?: string;
  email?: string;
  /** Must be a Neighborhood id — feeds cost-of-living data. */
  neighborhoodId?: string;
  /** Free-text landmark for the agency's reference only. Never used in calculations. */
  landmark?: string;
}
export interface Neighborhood {
  id: string;
  name: string;
  avgRent: number;
  avgFoodCost: number;
  avgTransportCost: number;
}
export interface Employer {
  id: string;
  name: string;
  sector: Sector;
  location: string;
  contact: string;
  createdByAgencyId: string;
}
export interface JobListing {
  id: string;
  title: string;
  sector: Sector;
  wage: number;
  neighborhoodId: string;
  employerId: string;
  vettedStatus: "vetted" | "pending";
  description: string;
}
export type PlacementStatus = "applied" | "on_hold" | "accepted" | "rejected" | "active" | "retained_30" | "exited_early";
export interface Placement {
  id: string;
  workerId: string;
  jobListingId: string;
  status: PlacementStatus;
  placementDate: string;
  riskFlag: "low" | "medium" | "high";
}
export interface Review {
  id: string;
  workerId: string;
  employerId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export const AGENCY_ID = "agency-1";

export const users: User[] = [
  { id: "u1", name: "Ram Bahadur Thapa", role: "worker", pipelineStatus: "active", district: "Sindhupalchok", phone: "98410 11111", email: "ram.thapa@example.com", neighborhoodId: "n1", landmark: "" },
  { id: "u2", name: "Sita Kumari Tamang", role: "worker", pipelineStatus: "placed", district: "Nuwakot", phone: "98410 22222" },
  { id: "u3", name: "Bikash Magar", role: "worker", pipelineStatus: "applied", district: "Gorkha", phone: "98410 33333" },
  { id: "u4", name: "Kamala Rai", role: "worker", pipelineStatus: "exited", district: "Okhaldhunga", phone: "98410 44444" },
  { id: "u5", name: "Hari Prasad Yadav", role: "worker", pipelineStatus: "applied", district: "Dhanusha", phone: "98410 55555" },
  { id: "u6", name: "Mina Gurung", role: "worker", pipelineStatus: "active", district: "Lamjung", phone: "98410 66666" },
  { id: "s1", name: "Anita Shrestha", role: "agency_staff" },
];

// Monthly NPR estimates for a single worker sharing a room.
export const neighborhoods: Neighborhood[] = [
  { id: "n1", name: "Kalanki", avgRent: 6000, avgFoodCost: 7000, avgTransportCost: 1500 },
  { id: "n2", name: "Koteshwor", avgRent: 6500, avgFoodCost: 7000, avgTransportCost: 1500 },
  { id: "n3", name: "Balaju", avgRent: 5500, avgFoodCost: 6500, avgTransportCost: 1200 },
  { id: "n4", name: "Thamel", avgRent: 10000, avgFoodCost: 9000, avgTransportCost: 1000 },
  { id: "n5", name: "Baneshwor", avgRent: 8000, avgFoodCost: 8000, avgTransportCost: 1500 },
  { id: "n6", name: "Boudha", avgRent: 7000, avgFoodCost: 7500, avgTransportCost: 1800 },
];

export const employers: Employer[] = [
  { id: "e1", name: "Hotel Himalayan Crest", sector: "hospitality", location: "Thamel", contact: "01-4412345", createdByAgencyId: AGENCY_ID },
  { id: "e2", name: "Everest Momo House", sector: "hospitality", location: "Baneshwor", contact: "01-4498765", createdByAgencyId: AGENCY_ID },
  { id: "e3", name: "Shikhar Builders Pvt. Ltd.", sector: "construction", location: "Kalanki", contact: "01-4276543", createdByAgencyId: AGENCY_ID },
  { id: "e4", name: "Sagarmatha Construction", sector: "construction", location: "Koteshwor", contact: "01-4600112", createdByAgencyId: AGENCY_ID },
  { id: "e5", name: "Bhatbhateni Mart (Balaju)", sector: "retail", location: "Balaju", contact: "01-4350099", createdByAgencyId: AGENCY_ID },
  { id: "e6", name: "Boudha Handicraft Store", sector: "retail", location: "Boudha", contact: "01-4470022", createdByAgencyId: AGENCY_ID },
];

export const jobListings: JobListing[] = [
  { id: "j1", title: "Kitchen Helper", sector: "hospitality", wage: 19000, neighborhoodId: "n4", employerId: "e1", vettedStatus: "vetted", description: "Help cooks with washing, chopping and kitchen cleaning in a busy hotel kitchen. Two meals a day included on shift." },
  { id: "j2", title: "Housekeeping Staff", sector: "hospitality", wage: 18000, neighborhoodId: "n4", employerId: "e1", vettedStatus: "vetted", description: "Clean and prepare guest rooms and hallways. Training given in the first week; uniform provided." },
  { id: "j3", title: "Waiter / Server", sector: "hospitality", wage: 17500, neighborhoodId: "n5", employerId: "e2", vettedStatus: "pending", description: "Take orders and serve food in a family momo restaurant. Evening shifts, tips shared among staff." },
  { id: "j4", title: "Mason Helper", sector: "construction", wage: 22000, neighborhoodId: "n1", employerId: "e3", vettedStatus: "vetted", description: "Mix cement, carry materials and assist masons on a residential building site. Safety gear provided." },
  { id: "j5", title: "Site Labourer", sector: "construction", wage: 20000, neighborhoodId: "n2", employerId: "e4", vettedStatus: "vetted", description: "General labour on a commercial construction site: digging, loading and site cleanup. Six-day week." },
  { id: "j6", title: "Store Shelf Stocker", sector: "retail", wage: 17300, neighborhoodId: "n3", employerId: "e5", vettedStatus: "vetted", description: "Unload deliveries and keep supermarket shelves stocked and tidy. Morning and day shifts." },
  { id: "j7", title: "Sales Assistant", sector: "retail", wage: 16000, neighborhoodId: "n6", employerId: "e6", vettedStatus: "pending", description: "Help customers, arrange displays and handle simple sales in a handicraft shop near Boudha Stupa." },
];

export const placements: Placement[] = [
  { id: "p1", workerId: "u1", jobListingId: "j4", status: "retained_30", placementDate: "2026-07-12", riskFlag: "low" },
  { id: "p2", workerId: "u6", jobListingId: "j1", status: "retained_30", placementDate: "2026-08-01", riskFlag: "medium" },
  { id: "p3", workerId: "u4", jobListingId: "j7", status: "exited_early", placementDate: "2026-08-10", riskFlag: "high" },
  { id: "p4", workerId: "u2", jobListingId: "j6", status: "active", placementDate: "2026-09-20", riskFlag: "medium" },
  { id: "p5", workerId: "u1", jobListingId: "j3", status: "on_hold", placementDate: "2026-09-28", riskFlag: "high" },
  { id: "p6", workerId: "u1", jobListingId: "j5", status: "accepted", placementDate: "2026-09-30", riskFlag: "medium" },
  { id: "p7", workerId: "u1", jobListingId: "j2", status: "rejected", placementDate: "2026-10-01", riskFlag: "high" },
];

export const reviews: Review[] = [
  { id: "r1", workerId: "u1", employerId: "e3", rating: 4, comment: "Salary paid on time. Safety gear was provided.", createdAt: "2026-08-20" },
  { id: "r2", workerId: "u6", employerId: "e1", rating: 5, comment: "Good food and fair hours. Manager is respectful.", createdAt: "2026-09-02" },
  { id: "r3", workerId: "u4", employerId: "e6", rating: 2, comment: "Hours were longer than promised. Pay was late.", createdAt: "2026-09-05" },
  { id: "r4", workerId: "u2", employerId: "e5", rating: 4, comment: "Clean workplace, friendly team.", createdAt: "2026-09-28" },
];
