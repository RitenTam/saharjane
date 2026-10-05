import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/AuthForm";
import { seo } from "@/lib/seo";
import type { Role } from "@/data/mock";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { role?: Role | undefined } => ({
    role: s["role"] === "agency_staff" ? "agency_staff" : s["role"] === "worker" ? "worker" : undefined,
  }),
  head: () => seo("Log in", "Log in to Sahar Jaane as a worker or agency staff member."),
  component: () => <AuthForm mode="login" initialRole={Route.useSearch().role ?? "worker"} />,
});
