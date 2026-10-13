import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AuthForm } from "@/components/AuthForm";
import { useSession } from "@/hooks/use-data";
import { StoreProvider } from "@/lib/store";
import { routeTree } from "@/routeTree.gen";

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-router")>("@tanstack/react-router");

  return {
    ...actual,
    Link: ({ children, className, to }: { children: React.ReactNode; className?: string; to: string | { to: string } }) => (
      <a href={typeof to === "string" ? to : to.to} className={className}>
        {children}
      </a>
    ),
    useNavigate: () => () => undefined,
  };
});

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each(["/trainings", "/agency/trainings"])("registers the %s page", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes(path);

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});

describe("AuthForm", () => {
  function SessionProbe() {
    const { session } = useSession();
    return <span>{session?.name ?? "signed out"}</span>;
  }

  it("uses email for worker registration and removes the phone field", () => {
    render(
      <StoreProvider>
        <AuthForm mode="register" initialRole="worker" />
      </StoreProvider>,
    );

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/phone number/i)).not.toBeInTheDocument();
  });

  it("completes demo login when Supabase is not configured", async () => {
    render(
      <StoreProvider>
        <AuthForm mode="login" initialRole="worker" />
        <SessionProbe />
      </StoreProvider>,
    );

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "worker@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => {
      expect(screen.getByText("Demo worker")).toBeInTheDocument();
    });
  });
});
