import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@frontend/containers/LoginForm";
import * as authService from "@frontend/services/auth.service";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@frontend/services/auth.service", () => ({ login: vi.fn() }));

const session = { token: "token", user: { id: "user-1", email: "ana@exemplo.com" } };

function submit(email: string) {
  render(<LoginForm />);
  fireEvent.change(screen.getByPlaceholderText("voce@exemplo.com"), {
    target: { value: email },
  });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

describe("LoginForm", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.resetAllMocks();
  });

  it("saves the session and goes to the dashboard", async () => {
    vi.mocked(authService.login).mockResolvedValue(session);

    submit("ana@exemplo.com");

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/dashboard"));
    expect(authService.login).toHaveBeenCalledWith("ana@exemplo.com");
    expect(JSON.parse(localStorage.getItem("session") ?? "null")).toEqual(session);
  });

  it("disables the button while logging in", () => {
    vi.mocked(authService.login).mockReturnValue(new Promise(() => {}));

    submit("ana@exemplo.com");

    expect(screen.getByRole("button", { name: "Entrando..." })).toBeDisabled();
  });

  it("shows the API error and allows trying again", async () => {
    vi.mocked(authService.login).mockRejectedValue(new Error("Email inválido"));

    submit("ana@exemplo.com");

    expect(await screen.findByText("Email inválido")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
    expect(router.push).not.toHaveBeenCalled();
    expect(localStorage.getItem("session")).toBeNull();
  });
});
