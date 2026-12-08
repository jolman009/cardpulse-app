import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({
  cancelQueries: vi.fn().mockResolvedValue(undefined),
  clear: vi.fn(),
  signOut: vi.fn().mockResolvedValue({ error: null }),
  navigate: vi.fn(),
}));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => actions }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: object) => ({ options }),
  useNavigate: () => actions.navigate,
  useRouteContext: () => ({ user: { email: "collector@example.com" } }),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signOut: actions.signOut } } }));
vi.mock("@/components/app-shell", () => ({
  AppShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Panel: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  TopBar: () => null,
}));
import { Route } from "@/routes/_authenticated/me";
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("Sign out navigation", () => {
  it("clears protected data, ends the session, and replaces history with the landing page", async () => {
    const Component = Route.options.component!;
    render(<Component />);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(actions.navigate).toHaveBeenCalledWith({ to: "/", replace: true }));
    expect(actions.cancelQueries).toHaveBeenCalledOnce();
    expect(actions.clear).toHaveBeenCalledOnce();
    expect(actions.signOut).toHaveBeenCalledOnce();
    expect(actions.cancelQueries.mock.invocationCallOrder[0]).toBeLessThan(actions.clear.mock.invocationCallOrder[0]!);
    expect(actions.clear.mock.invocationCallOrder[0]).toBeLessThan(actions.signOut.mock.invocationCallOrder[0]!);
    expect(actions.signOut.mock.invocationCallOrder[0]).toBeLessThan(actions.navigate.mock.invocationCallOrder[0]!);
  });
});
