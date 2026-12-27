import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AddTaskModal } from "@frontend/containers/AddTaskModal";
import * as tasksService from "@frontend/services/tasks.service";

vi.mock("@frontend/services/tasks.service", () => ({ createTask: vi.fn() }));

function renderModal() {
  const onClose = vi.fn();
  const onCreated = vi.fn();
  render(<AddTaskModal token="token" onClose={onClose} onCreated={onCreated} />);
  const input = screen.getByPlaceholderText("Título da task");
  return { input, onClose, onCreated };
}

function submit(input: HTMLElement, title: string) {
  fireEvent.change(input, { target: { value: title } });
  fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
}

describe("AddTaskModal", () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("starts empty and limits the title to 200 characters", () => {
    const { input } = renderModal();

    expect(input).toHaveValue("");
    expect(input).toHaveAttribute("maxLength", "200");
  });

  it("creates the task and notifies the parent", async () => {
    vi.mocked(tasksService.createTask).mockResolvedValue({
      id: "task-1",
      title: "Comprar leite",
      status: "TODO",
    });
    const { input, onCreated } = renderModal();

    submit(input, "Comprar leite");

    await waitFor(() => expect(onCreated).toHaveBeenCalled());
    expect(tasksService.createTask).toHaveBeenCalledWith("token", "Comprar leite");
  });

  it("disables the button while adding", () => {
    vi.mocked(tasksService.createTask).mockReturnValue(new Promise(() => {}));
    const { input } = renderModal();

    submit(input, "Comprar leite");

    expect(screen.getByRole("button", { name: "Adicionando..." })).toBeDisabled();
  });

  it("shows the API error and keeps the modal open", async () => {
    vi.mocked(tasksService.createTask).mockRejectedValue(new Error("Título é obrigatório"));
    const { input, onClose, onCreated } = renderModal();

    submit(input, "   ");

    expect(await screen.findByText("Título é obrigatório")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Adicionar" })).toBeEnabled();
    expect(onCreated).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each([
    ["Cancelar is clicked", () => fireEvent.click(screen.getByRole("button", { name: "Cancelar" }))],
    ["Escape is pressed", () => fireEvent.keyDown(window, { key: "Escape" })],
  ])("closes without creating when %s", (_case, close) => {
    const { onClose } = renderModal();

    close();

    expect(onClose).toHaveBeenCalled();
    expect(tasksService.createTask).not.toHaveBeenCalled();
  });
});
