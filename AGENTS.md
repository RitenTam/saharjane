<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Demo marketplace data remains seeded in `src/data/mock.ts` and in-memory in `src/lib/store.tsx`; UI reads/writes only via hooks in `src/hooks/use-data.ts`.
- Authentication is real Supabase Auth. `src/lib/store.tsx` derives its session from `supabase.auth.onAuthStateChange`; user profiles are stored in `public.profiles` and keyed by the Supabase Auth user ID.
- Never add mock login credentials, client-side role switching, or a second source of truth for authentication.
- Retention risk logic lives in `computeRisk` (use-data.ts) — single source for listings, placements and the new-placement check.
- Demo role switching uses the mocked session in the store; no real auth.
