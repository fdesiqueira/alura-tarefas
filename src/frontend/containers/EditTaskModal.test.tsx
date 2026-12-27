import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EditTaskModal } from "@frontend/containers/EditTaskModal";
import * as tasksService from "@frontend/services/tasks.service";

vi.mock("@frontend/services/tasks.service", () => ({
  updateTaskTitle: vi.fn(),
}));

const task = { id: "task-1", title: "Comprar leite", status: "TODO" as const };

function renderModal() {
  const onClose = vi.fn();
  const onUpdated = vi.fn();
  render(
    <EditTaskModal token="token" task={task} onClose={onClose} onUpdated={onUpdated} />,
  );
  const input = screen.getByRole("textbox", { name: "Título da task" });
  return { input, onClose, onUpdated };
}

describe("EditTaskModal", () => {
  afterEach(() => {
    cleanup();
    vi.mocked(tasksService.updateTaskTitle).mockReset();
  });

  it("starts with the current title", () => {
    const { input } = renderModal();

    expect(input).toHaveValue("Comprar leite");
  });

  it("limits the title to 200 characters", () => {
    const { input } = renderModal();

    expect(input).toHaveAttribute("maxLength", "200");
  });

  it("closes without saving when cancelled", () => {
    const { onClose } = renderModal();

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onClose).toHaveBeenCalled();
    expect(tasksService.updateTaskTitle).not.toHaveBeenCalled();
  });

  it("saves the new title and notifies the parent", async () => {
    vi.mocked(tasksService.updateTaskTitle).mockResolvedValue({ ...task, title: "Comprar pão" });
    const { input, onUpdated } = renderModal();

    fireEvent.change(input, { target: { value: "Comprar pão" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(onUpdated).toHaveBeenCalled());
    expect(tasksService.updateTaskTitle).toHaveBeenCalledWith("token", "task-1", "Comprar pão");
  });

  it("disables the save button while saving", () => {
    vi.mocked(tasksService.updateTaskTitle).mockReturnValue(new Promise(() => {}));
    renderModal();

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(screen.getByRole("button", { name: "Salvando..." })).toBeDisabled();
  });

  it("shows the API error and keeps the modal open", async () => {
    vi.mocked(tasksService.updateTaskTitle).mockRejectedValue(new Error("Título é obrigatório"));
    const { input, onUpdated } = renderModal();

    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Título é obrigatório")).toBeInTheDocument();
    expect(onUpdated).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
  });
});
