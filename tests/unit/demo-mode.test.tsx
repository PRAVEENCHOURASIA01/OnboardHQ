import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const signIn = vi.fn();
vi.mock("@/lib/actions/auth", () => ({ signIn: (...args: unknown[]) => signIn(...args) }));

import { LoginForm } from "@/app/(auth)/login/login-form";
import { DemoBanner } from "@/components/shared/demo-banner";

const demo = { email: "demo@onboardhq.test", password: "public-demo-password" };

describe("LoginForm demo mode", () => {
  beforeEach(() => signIn.mockReset().mockResolvedValue({ ok: false, error: "Invalid email or password." }));

  it("offers no demo sign-in on a private deployment", () => {
    render(<LoginForm />);
    expect(screen.queryByRole("button", { name: /demo user/i })).not.toBeInTheDocument();
  });

  it("signs in with the public demo account in one click", async () => {
    render(<LoginForm next="/clients" demo={demo} />);
    expect(screen.getByText(demo.email)).toBeInTheDocument();
    // The password is never rendered as text.
    expect(screen.queryByText(demo.password)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /sign in as demo user/i }));

    await waitFor(() => expect(signIn).toHaveBeenCalledWith(demo, "/clients"));
    expect(screen.getByLabelText("Email")).toHaveValue(demo.email);
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
  });
});

describe("DemoBanner", () => {
  it("explains that demo data is shared and reset, and links to self-hosting", () => {
    render(<DemoBanner />);
    expect(screen.getByRole("note")).toHaveTextContent(/every visitor can see and change/i);
    expect(screen.getByRole("link", { name: /run your own copy/i })).toHaveAttribute(
      "href",
      "https://github.com/PRAVEENCHOURASIA01/OnboardHQ#use-it-for-your-team",
    );
  });
});
