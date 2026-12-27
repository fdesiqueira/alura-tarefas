import { expect, test } from "@playwright/test";

test("redirects to login when there is no session", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/login$/);
});

test("logs in, then creates, edits, updates and removes a task", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("voce@exemplo.com").fill(`e2e-${Date.now()}@exemplo.com`);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Nenhuma task ainda.")).toBeVisible();

  await page.getByRole("button", { name: "Nova task" }).click();
  await page.getByPlaceholder("Título da task").fill("Comprar leite");
  await page.getByRole("button", { name: "Adicionar" }).click();
  await expect(page.getByText("Comprar leite", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Editar task Comprar leite" }).click();
  await page.getByRole("textbox", { name: "Título da task" }).fill("Comprar pão");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Comprar pão", { exact: true })).toBeVisible();

  const status = page.getByRole("combobox", { name: "Status da task Comprar pão" });
  await status.selectOption("DONE");
  await expect(status).toBeEnabled();
  await page.reload();
  await expect(status).toHaveValue("DONE");

  await page.getByRole("button", { name: "Remover task Comprar pão" }).click();
  await page.getByRole("button", { name: "Remover", exact: true }).click();
  await expect(page.getByText("Nenhuma task ainda.")).toBeVisible();
});
