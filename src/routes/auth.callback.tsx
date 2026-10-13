import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export const Route = createFileRoute("/auth/callback")({
  validateSearch: (search: Record<string, unknown>) => ({
    next: search["next"] === "/agency" ? "/agency" : "/jobs",
    role: search["role"] === "agency_staff" ? "agency_staff" : undefined,
  }),
  component: AuthCallback,
});

function AuthCallback() {
  const { next, role } = Route.useSearch();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!session) throw new Error("Google sign-in did not create a session.");

        if (role) {
          const { error: profileError } = await supabase
            .from("profiles")
            .update({ role })
            .eq("id", session.user.id);
          if (profileError) throw profileError;
        }

        if (active) await navigate({ to: next, replace: true });
      } catch (callbackError) {
        if (active) {
          setError(
            callbackError instanceof Error
              ? callbackError.message
              : "Could not finish Google sign-in.",
          );
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [navigate, next, role]);

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <p role={error ? "alert" : "status"} className={error ? "font-semibold text-destructive" : ""}>
        {error ?? "Finishing Google sign-in…"}
      </p>
    </main>
  );
}
