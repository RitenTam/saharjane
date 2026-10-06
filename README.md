# Sahar Jaane Connect (70)

Build the frontend only for a web app called "Sahar Jaane" — a B2B2C platform for staffing/manpower agencies in Nepal that recruit rural migrant workers for placement into urban jobs in Kathmandu. Do not set up Supabase or any real backend/database/auth — I will connect my own backend separately afterward. Instead, build the complete UI/UX using local mock data and React state/context so every screen is fully functional and demoable on its own, with a clean separation between UI and data so it's easy to swap mock data for real API calls later.

Tech stack (required):
- React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- No Supabase, no backend, no real authentication — use a mocked auth/session (e.g., a local context that fakes "logged in as Worker" / "logged in as Agency Staff" with a simple role switcher for demo purposes)
- All data (users, listings, neighborhoods, placements, reviews) should live in local mock JSON/TypeScript data files, loaded into React state — structure this data to match the shape described below so it maps cleanly onto real database tables later
- Organize API-like interactions behind a simple service/hook layer (e.g., useJobListings(), useNeighborhoods(), usePlacements()) that currently reads from mock data, so I can later swap the internals of these functions for real API/Supabase calls without changing any UI components

Two user roles with separate UI flows (mock role switcher, no real auth):

1. Migrant Worker view
   - Login/register screens (UI only, no real validation needed beyond basic form handling)
   - Job listings page — browse mock listings, filterable by sector: hospitality, construction, retail
   - Cost-of-living calculator — select from 5–6 named Kathmandu neighborhoods (mock data), display estimated rent, food, and transport
   - "Realistic Budget Simulator" — input a wage + select neighborhood → show a budget breakdown (wage minus rent/food/transport) with a clear visual indicator (green = sufficient, red = insufficient)
   - Employer ratings — view mock reviews per employer, and a form to submit a new rating/review (stores to local state only)
   - Static labor-rights info page (working hours, minimum wage reference)

2. Agency Staff view
   - Login/register screens (UI only)
   - Candidate pipeline table — list of mock workers with status (applied, placed, active, exited)
   - Employer client management — list/add/edit employer records (name, sector, location, contact) stored in local state
   - Job listing management — create/edit listings tied to an employer and neighborhood (local state)
   - Create placement flow — select a worker + job listing, show a computed retention-risk flag (client-side logic comparing wage to the selected neighborhood's mock cost-of-living data) before confirming
   - Placement tracking table — status per placement (active / retained 30+ days / exited early), editable manually
   - Simple retention dashboard — a stat/chart showing % of placements retained, computed from local mock data

Mock data shape to use (so backend integration later is easy):
- User { id, name, role: "worker" | "agency_staff" }
- Neighborhood { id, name, avgRent, avgFoodCost, avgTransportCost }
- Employer { id, name, sector, location, createdByAgencyId }
- JobListing { id, title, sector, wage, neighborhoodId, employerId, vettedStatus }
- Placement { id, workerId, jobListingId, status, placementDate, riskFlag }
- Review { id, workerId, employerId, rating, comment, createdAt }

Seed the mock data with 5–6 realistic Kathmandu neighborhoods, a handful of sample employers across the 3 sectors, several job listings, a few sample workers, and a few sample placements/reviews, so every screen looks populated and demoable immediately.

Scope limits — do not add beyond this:
- Kathmandu only, 3 sectors only (hospitality, construction, retail), 5–6 neighborhoods only
- No real backend, no real auth, no payment integration, no chatbot, no automated job matching
- Business model (agency pays per retained placement / subscription) should appear only as UI copy on the agency dashboard — no billing logic

Design direction: Clean, high-contrast, mobile-first UI optimized for readability on low-end Android screens. Keep the agency dashboard scannable at a glance. Include a simple role switcher (Worker / Agency Staff) somewhere visible, like a toggle in the header, purely for demo navigation between the two views since there's no real auth yet.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/616e0046-774f-4f01-b790-68fd6bc4388d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
