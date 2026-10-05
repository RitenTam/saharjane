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
- Frontend-only with mock data: seeds in `src/data/mock.ts`, in-memory state in `src/lib/store.tsx`; UI reads/writes only via hooks in `src/hooks/use-data.ts` — so a real backend can replace hook internals without touching UI.
- Retention risk logic lives in `computeRisk` (use-data.ts) — single source for listings, placements and the new-placement check.
- Demo role switching uses the mocked session in the store; no real auth.
