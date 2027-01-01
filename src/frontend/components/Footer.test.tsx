import { act, cleanup, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Footer } from "@frontend/components/Footer";

const EMAIL = "fdesiqueira.ti@gmail.com";

describe("Footer", () => {
  beforeEach(() => {
    // Só o Date é falso: o relógio do "navegador" fica em 2031.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2031, 0, 1, 12));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("shows the year, the author and the email", () => {
    render(<Footer initialYear={2031} />);

    expect(screen.getByRole("contentinfo")).toHaveTextContent(
      `© 2031 · Criado por Fernando de Siqueira · ${EMAIL}`,
    );
  });

  it("links the email with mailto", () => {
    render(<Footer initialYear={2031} />);

    expect(screen.getByRole("link", { name: EMAIL })).toHaveAttribute("href", `mailto:${EMAIL}`);
  });

  it("shows the browser year when it differs from initialYear", () => {
    render(<Footer initialYear={2030} />);

    expect(screen.getByRole("contentinfo")).toHaveTextContent("© 2031");
    expect(screen.getByRole("contentinfo")).not.toHaveTextContent("2030");
  });

  it("renders initialYear on the server", () => {
    const html = renderToString(<Footer initialYear={2030} />);

    expect(html).toContain("2030");
    expect(html).not.toContain("2031");
  });

  it("hydrates without mismatch and then shows the browser year", async () => {
    const consoleError = vi.spyOn(console, "error");
    const onRecoverableError = vi.fn();
    const container = document.createElement("div");
    container.innerHTML = renderToString(<Footer initialYear={2030} />);
    document.body.appendChild(container);

    const root = await act(async () =>
      hydrateRoot(container, <Footer initialYear={2030} />, { onRecoverableError }),
    );

    expect(container).toHaveTextContent("© 2031");
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    act(() => root.unmount());
  });
});
