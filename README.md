# Sahar Jaane Connect (70)

Sahar Jaane is a B2B2C platform for staffing/manpower agencies in Nepal that recruit rural migrant workers for placement into urban jobs in Kathmandu. Email/password authentication and user profiles use Supabase. Marketplace and agency demo data remains seeded/local unless a feature already reads or writes its corresponding Supabase table.

Tech stack (required):
- React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- Supabase Auth for registration, login, session restoration, and logout; user profile records are stored in `public.profiles` and linked to `auth.users.id`
- All data (users, listings, neighborhoods, placements, reviews) should live in local mock JSON/TypeScript data files, loaded into React state — structure this data to match the shape described below so it maps cleanly onto real database tables later
- Organize API-like interactions behind a simple service/hook layer (e.g., useJobListings(), useNeighborhoods(), usePlacements()) that currently reads from mock data, so I can later swap the internals of these functions for real API/Supabase calls without changing any UI components

Two user roles with separate UI flows (mock role switcher, no real auth):

1. Migrant Worker view
   - Login/register screens backed by Supabase Auth
   - Job listings page — browse mock listings, filterable by sector: hospitality, construction, retail
   - Cost-of-living calculator — select from 5–6 named Kathmandu neighborhoods (mock data), display estimated rent, food, and transport
   - "Realistic Budget Simulator" — input a wage + select neighborhood → show a budget breakdown (wage minus rent/food/transport) with a clear visual indicator (green = sufficient, red = insufficient)
   - Employer ratings — view mock reviews per employer, and a form to submit a new rating/review (stores to local state only)
   - Static labor-rights info page (working hours, minimum wage reference)

2. Agency Staff view
   - Login/register screens backed by Supabase Auth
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

Scope limits:
- Kathmandu only, 3 sectors only (hospitality, construction, retail), 5–6 neighborhoods only
- No payment integration, chatbot, or automated job matching
- Business model (agency pays per retained placement / subscription) should appear only as UI copy on the agency dashboard — no billing logic

Design direction: Clean, high-contrast, mobile-first UI optimized for readability on low-end Android screens. Keep the agency dashboard scannable at a glance. The authenticated profile's role determines the application view.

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

### Supabase authentication setup

1. Create a Supabase project and enable the Email and Google providers under **Authentication → Providers**. For Google, create an OAuth web client in Google Cloud, copy its client ID and secret into the Supabase Google provider settings, and add the Supabase callback URL shown there to the Google OAuth client's authorized redirect URIs.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to your project's URL and public anon/publishable key. Never use a service-role key in this frontend.
3. Apply `supabase/migrations/20261007120931_create_profiles.sql` to the project using the Supabase SQL Editor or Supabase CLI. The migration creates `public.profiles`, enables owner-only RLS, creates profiles from new Auth users, and backfills existing users.
4. Apply `supabase/migrations/20261007125500_create_applications_and_notifications.sql`. It creates RLS-protected job applications and worker notifications, derives each application’s agency from the job’s employer, prevents duplicate worker/job applications, and creates a notification whenever an agency accepts, rejects, or puts an application on hold. It expects the existing `public.job_listings` and `public.employers` tables, with job-to-employer and employer-to-agency ownership fields.
5. Apply `supabase/migrations/20261007133000_worker_profiles_and_jobs.sql`. It adds missing profile fields used by profile saves, syncs profile email from Supabase Auth, and allows signed-in users to read job listings and employer details. The current `job_listings` schema has no availability/status column, so all rows are treated as available.
6. Apply `supabase/migrations/20261007141200_employer_write_policies.sql` and `supabase/migrations/20261007142600_ensure_neighborhoods_available.sql`. They allow agency-owned employer writes and seed and expose the UUID-backed neighborhoods required when creating job listings.
7. Apply `supabase/migrations/20261007150000_training_programs.sql`. It creates the training-program and training-application tables, with row-level security for worker applications and agency-owned programs. Training pages return a setup error until this migration is applied to the same Supabase project configured in `.env.local`.
8. If the training tables were created before applying the latest changes, also run `supabase/migrations/20261007155700_fix_training_profile_rls_recursion.sql` to fix applicant profile access without recursive row-level security checks.
9. In **Authentication → URL Configuration**, add the OAuth callback URL (for example `http://localhost:5173/auth/callback`) to the allowed redirect URLs.
10. Start the app with `npm run dev`. Register with a real email address; if email confirmation is enabled, confirm the message before logging in.
11. Apply `supabase/migrations/20261014000000_sync_oauth_profile_role.sql` and `supabase/migrations/20261014001000_allow_users_to_set_registration_role.sql` so Google registration can persist the selected worker or agency-staff role in `public.profiles`.
