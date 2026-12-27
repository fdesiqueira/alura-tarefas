import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardView } from "@frontend/containers/DashboardView";
import * as authService from "@frontend/services/auth.service";
import * as tasksService from "@frontend/services/tasks.service";

// Mesmo objeto a cada render, como no Next: o efeito de carga depende dele.
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@frontend/services/auth.service", () => ({ logout: vi.fn() }));
vi.mock("@frontend/services/tasks.service", () => ({
  listTasks: vi.fn(),
  createTask: vi.fn(),
  deleteTask: vi.fn(),
  updateTaskStatus: vi.fn(),
  updateTaskTitle: vi.fn(),
}));

const task = { id: "task-1", title: "Comprar leite", status: "TODO" as const };

function signIn() {
  localStorage.setItem(
    "session",
    JSON.stringify({ token: "token", user: { id: "user-1", email: "ana@exemplo.com" } }),
  );
}

async function renderWithTask() {
  vi.mocked(tasksService.listTasks).mockResolvedValue({ tasks: [task] });
  render(<DashboardView />);
  await screen.findByText("Comprar leite");
}

function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

describe("DashboardView", () => {
  beforeEach(signIn);

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.resetAllMocks();
  });

  it("redirects to login without a session", () => {
    localStorage.clear();

    render(<DashboardView />);

    expect(router.replace).toHaveBeenCalledWith("/login");
    expect(tasksService.listTasks).not.toHaveBeenCalled();
  });

  it("lists the tasks of the signed in user", async () => {
    await renderWithTask();

    expect(screen.getByText("ana@exemplo.com")).toBeInTheDocument();
    expect(tasksService.listTasks).toHaveBeenCalledWith("token");
  });

  it("shows the empty state", async () => {
    vi.mocked(tasksService.listTasks).mockResolvedValue({ tasks: [] });

    render(<DashboardView />);

    expect(await screen.findByText("Nenhuma task ainda.")).toBeInTheDocument();
  });

  it("shows an error when the list cannot be loaded", async () => {
    vi.mocked(tasksService.listTasks).mockRejectedValue(new Error("falhou"));

    render(<DashboardView />);

    expect(
      await screen.findByText("Não foi possível atualizar a lista de tasks."),
    ).toBeInTheDocument();
  });

  describe("when the initial load fails", () => {
    const message = "Não foi possível atualizar a lista de tasks.";

    async function renderWithLoadError() {
      vi.mocked(tasksService.listTasks).mockRejectedValueOnce(new Error("falhou"));
      render(<DashboardView />);
      await screen.findByText(message);
    }

    function expectErrorState() {
      expect(screen.getByText(message)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeEnabled();
      expect(screen.queryByText("Carregando...")).not.toBeInTheDocument();
      expect(screen.queryByText("Nenhuma task ainda.")).not.toBeInTheDocument();
    }

    function expectNoErrorState() {
      expect(screen.queryByText(message)).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Tentar novamente" }),
      ).not.toBeInTheDocument();
    }

    it("offers to try again instead of loading forever", async () => {
      await renderWithLoadError();

      expectErrorState();
    });

    it("shows the loading state while trying again", async () => {
      await renderWithLoadError();
      vi.mocked(tasksService.listTasks).mockReturnValue(new Promise(() => {}));

      click("Tentar novamente");

      expect(screen.getByText("Carregando...")).toBeInTheDocument();
      expectNoErrorState();
      expect(tasksService.listTasks).toHaveBeenCalledTimes(2);
      expect(tasksService.listTasks).toHaveBeenLastCalledWith("token");
    });

    it("shows the list when trying again succeeds", async () => {
      await renderWithLoadError();
      vi.mocked(tasksService.listTasks).mockResolvedValue({ tasks: [task] });

      click("Tentar novamente");

      expect(await screen.findByText("Comprar leite")).toBeInTheDocument();
      expectNoErrorState();
      expect(screen.queryByText("Carregando...")).not.toBeInTheDocument();
    });

    it("shows the empty state when trying again returns no tasks", async () => {
      await renderWithLoadError();
      vi.mocked(tasksService.listTasks).mockResolvedValue({ tasks: [] });

      click("Tentar novamente");

      expect(await screen.findByText("Nenhuma task ainda.")).toBeInTheDocument();
      expectNoErrorState();
      expect(screen.queryByText("Carregando...")).not.toBeInTheDocument();
    });

    it("offers to try again once more when the new attempt fails", async () => {
      await renderWithLoadError();
      vi.mocked(tasksService.listTasks).mockRejectedValueOnce(new Error("falhou"));

      click("Tentar novamente");

      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(tasksService.listTasks).toHaveBeenCalledTimes(2);
      expectErrorState();
    });
  });

  it("keeps the list, without a retry button, when a reload fails", async () => {
    await renderWithTask();
    vi.mocked(tasksService.listTasks).mockRejectedValueOnce(new Error("falhou"));

    click("Editar task Comprar leite");
    click("Salvar");

    expect(
      await screen.findByText("Não foi possível atualizar a lista de tasks."),
    ).toBeInTheDocument();
    expect(screen.getByText("Comprar leite")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Tentar novamente" }),
    ).not.toBeInTheDocument();
  });

  it("reloads the list after creating a task", async () => {
    await renderWithTask();
    vi.mocked(tasksService.listTasks).mockResolvedValue({
      tasks: [task, { id: "task-2", title: "Comprar pão", status: "TODO" }],
    });

    click("Nova task");
    fireEvent.change(screen.getByPlaceholderText("Título da task"), {
      target: { value: "Comprar pão" },
    });
    click("Adicionar");

    expect(await screen.findByText("Comprar pão")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Adicionar" })).not.toBeInTheDocument();
  });

  it("reloads the list after removing a task", async () => {
    await renderWithTask();
    vi.mocked(tasksService.listTasks).mockResolvedValue({ tasks: [] });

    click("Remover task Comprar leite");
    click("Remover");

    expect(await screen.findByText("Nenhuma task ainda.")).toBeInTheDocument();
    expect(tasksService.deleteTask).toHaveBeenCalledWith("token", "task-1");
    expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument();
  });

  it("reloads the list after editing a task", async () => {
    await renderWithTask();
    vi.mocked(tasksService.listTasks).mockResolvedValue({
      tasks: [{ ...task, title: "Comprar pão" }],
    });

    click("Editar task Comprar leite");
    click("Salvar");

    expect(await screen.findByText("Comprar pão")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Salvar" })).not.toBeInTheDocument();
  });

  it("updates the status and reloads the list", async () => {
    await renderWithTask();
    vi.mocked(tasksService.listTasks).mockResolvedValue({
      tasks: [{ ...task, status: "DONE" }],
    });
    const status = screen.getByRole("combobox", { name: "Status da task Comprar leite" });

    fireEvent.change(status, { target: { value: "DONE" } });

    await waitFor(() => expect(status).toHaveValue("DONE"));
    await waitFor(() => expect(status).toBeEnabled());
    expect(tasksService.updateTaskStatus).toHaveBeenCalledWith("token", "task-1", "DONE");
  });

  it("shows an error when the status update fails", async () => {
    await renderWithTask();
    vi.mocked(tasksService.updateTaskStatus).mockRejectedValue(new Error("falhou"));

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "DONE" } });

    expect(
      await screen.findByText("Não foi possível atualizar o status da task."),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveValue("TODO");
    expect(screen.getByRole("combobox")).toBeEnabled();
  });

  it("disables the task controls while the status is updating", async () => {
    await renderWithTask();
    vi.mocked(tasksService.updateTaskStatus).mockReturnValue(new Promise(() => {}));

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "DONE" } });

    expect(screen.getByRole("combobox")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Editar task Comprar leite" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remover task Comprar leite" })).toBeDisabled();
  });

  it("shows an error when the reload fails and clears it after a successful one", async () => {
    await renderWithTask();
    const message = "Não foi possível atualizar a lista de tasks.";
    vi.mocked(tasksService.listTasks).mockRejectedValueOnce(new Error("falhou"));

    click("Editar task Comprar leite");
    click("Salvar");

    expect(await screen.findByText(message)).toBeInTheDocument();

    click("Editar task Comprar leite");
    click("Salvar");

    await waitFor(() => expect(screen.queryByText(message)).not.toBeInTheDocument());
  });

  it.each(["Nova task", "Editar task Comprar leite", "Remover task Comprar leite"])(
    "closes the modal opened by %s when cancelled",
    async (opener) => {
      await renderWithTask();

      click(opener);
      click("Cancelar");

      expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument();
    },
  );

  it("acts only on the chosen task when there is more than one", async () => {
    const other = { id: "task-2", title: "Comprar pão", status: "TODO" as const };
    vi.mocked(tasksService.listTasks).mockResolvedValue({ tasks: [task, other] });
    vi.mocked(tasksService.updateTaskStatus).mockReturnValue(new Promise(() => {}));
    render(<DashboardView />);
    await screen.findByText("Comprar pão");

    click("Remover task Comprar pão");
    click("Remover");
    await waitFor(() => expect(tasksService.deleteTask).toHaveBeenCalledWith("token", "task-2"));
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument(),
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Status da task Comprar pão" }), {
      target: { value: "DONE" },
    });

    expect(screen.getByRole("button", { name: "Editar task Comprar pão" })).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Status da task Comprar leite" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Editar task Comprar leite" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Remover task Comprar leite" })).toBeEnabled();
  });

  it("clears the session and goes home on logout", async () => {
    await renderWithTask();

    click("Sair");

    expect(localStorage.getItem("session")).toBeNull();
    expect(authService.logout).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith("/");
  });
});
