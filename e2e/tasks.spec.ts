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

test("tries again after the initial task load fails", async ({ page, request }) => {
  const email = `e2e-retry-${Date.now()}@exemplo.com`;
  const login = await request.post("/api/auth/login", { data: { email } });
  const { token } = await login.json();
  await request.post("/api/tasks", {
    headers: { Authorization: `Bearer ${token}` },
    data: { title: "Comprar leite" },
  });

  // Só a primeira listagem falha; as demais chegam ao servidor.
  let hasFailed = false;
  await page.route("**/api/tasks", async (route) => {
    if (hasFailed || route.request().method() !== "GET") return route.continue();
    hasFailed = true;
    await route.fulfill({ status: 500, json: { error: "falhou" } });
  });

  await page.goto("/login");
  await page.getByPlaceholder("voce@exemplo.com").fill(email);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Não foi possível atualizar a lista de tasks.")).toBeVisible();
  await expect(page.getByText("Carregando...")).toBeHidden();

  await page.getByRole("button", { name: "Tentar novamente" }).click();

  await expect(page.getByText("Comprar leite", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Tentar novamente" })).toBeHidden();
});
