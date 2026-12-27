import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeleteTaskModal } from "@frontend/containers/DeleteTaskModal";
import * as tasksService from "@frontend/services/tasks.service";

vi.mock("@frontend/services/tasks.service", () => ({ deleteTask: vi.fn() }));

const task = { id: "task-1", title: "Comprar leite" };

function renderModal() {
  const onClose = vi.fn();
  const onDeleted = vi.fn();
  render(
    <DeleteTaskModal token="token" task={task} onClose={onClose} onDeleted={onDeleted} />,
  );
  return { onClose, onDeleted };
}

function confirm() {
  fireEvent.click(screen.getByRole("button", { name: "Remover" }));
}

describe("DeleteTaskModal", () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("asks for confirmation naming the task", () => {
    renderModal();

    expect(screen.getByText(/remover "Comprar leite"\?/)).toBeInTheDocument();
    expect(tasksService.deleteTask).not.toHaveBeenCalled();
  });

  it("deletes the task and notifies the parent", async () => {
    vi.mocked(tasksService.deleteTask).mockResolvedValue(undefined);
    const { onDeleted } = renderModal();

    confirm();

    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(tasksService.deleteTask).toHaveBeenCalledWith("token", "task-1");
  });

  it("disables the button while removing", () => {
    vi.mocked(tasksService.deleteTask).mockReturnValue(new Promise(() => {}));
    renderModal();

    confirm();

    expect(screen.getByRole("button", { name: "Removendo..." })).toBeDisabled();
  });

  it("shows the API error and keeps the modal open", async () => {
    vi.mocked(tasksService.deleteTask).mockRejectedValue(new Error("Task não encontrada"));
    const { onClose, onDeleted } = renderModal();

    confirm();

    expect(await screen.findByText("Task não encontrada")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remover" })).toBeEnabled();
    expect(onDeleted).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each([
    ["Cancelar is clicked", () => fireEvent.click(screen.getByRole("button", { name: "Cancelar" }))],
    ["Escape is pressed", () => fireEvent.keyDown(window, { key: "Escape" })],
  ])("closes without deleting when %s", (_case, close) => {
    const { onClose } = renderModal();

    close();

    expect(onClose).toHaveBeenCalled();
    expect(tasksService.deleteTask).not.toHaveBeenCalled();
  });
});
