import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/AuthForm";
import { seo } from "@/lib/seo";
import type { Role } from "@/data/mock";

export const Route = createFileRoute("/register")({
  validateSearch: (s: Record<string, unknown>): { role?: Role | undefined } => ({
    role: s["role"] === "agency_staff" ? "agency_staff" : s["role"] === "worker" ? "worker" : undefined,
  }),
  head: () => seo("Register", "Create a Sahar Jaane account as a worker or agency staff member."),
  component: () => <AuthForm mode="register" initialRole={Route.useSearch().role ?? "worker"} />,
});
