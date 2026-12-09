import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/test-utils";
import LoginPage from "../page";
import { useAuthStore } from "@/stores/auth.store";
import { mockRouter } from "../../../../../vitest.setup";

vi.mock("../_components/login-branding-panel", () => ({
  LoginBrandingPanel: () => <div data-testid="branding-panel" />,
}));

describe("LoginPage Guest Guard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: null,
      status: "unauthenticated",
      errorMessage: null,
    });
  });

  it("shows session checking indicator while status is idle", () => {
    useAuthStore.setState({ status: "idle", user: null });

    renderWithProviders(<LoginPage />);

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByLabelText(/NIP \/ NIS/i)).not.toBeInTheDocument();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it("redirects authenticated admin directly to /dashboard without showing login form", () => {
    useAuthStore.setState({
      status: "authenticated",
      user: {
        uid: "admin-1",
        role: "admin",
        displayName: "Admin",
        identifier: "admin",
        linkedDocId: "",
        programType: null,
      },
    });

    renderWithProviders(<LoginPage />);

    expect(mockRouter.replace).toHaveBeenCalledWith("/dashboard");
    expect(screen.queryByLabelText(/NIP \/ NIS/i)).not.toBeInTheDocument();
  });

  it("renders LoginForm when unauthenticated", () => {
    useAuthStore.setState({ status: "unauthenticated", user: null });

    renderWithProviders(<LoginPage />);

    expect(screen.getByLabelText(/NIP \/ NIS/i)).toBeInTheDocument();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it("keeps LoginForm mounted during active login submission (status=loading)", () => {
    useAuthStore.setState({ status: "loading", user: null });

    renderWithProviders(<LoginPage />);

    expect(screen.getByLabelText(/NIP \/ NIS/i)).toBeInTheDocument();
  });
});
