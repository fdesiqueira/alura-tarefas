import { expect, test, type Page } from "@playwright/test";

const EMAIL = "fdesiqueira.ti@gmail.com";

const newEmail = () => `e2e-footer-${Date.now()}-${Math.random().toString(36).slice(2)}@exemplo.com`;

async function submitLogin(page: Page, email: string) {
  await page.goto("/login");
  await page.getByPlaceholder("voce@exemplo.com").fill(email);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function login(page: Page) {
  await submitLogin(page, newEmail());
  await expect(page.getByText("Nenhuma task ainda.")).toBeVisible();
}

// Base do rodapé colada na base da janela, sem depender da altura do conteúdo.
async function expectPinnedToViewport(page: Page) {
  await expect(page.getByRole("contentinfo")).toBeInViewport({ ratio: 1 });
  await expect
    .poll(async () => {
      const box = await page.getByRole("contentinfo").boundingBox();
      return Math.abs(box!.y + box!.height - page.viewportSize()!.height);
    })
    .toBeLessThanOrEqual(1);
}

const scrollToEnd = (page: Page) =>
  page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

async function expectFooter(page: Page, year: number) {
  const footer = page.getByRole("contentinfo");
  await expect(footer).toBeVisible();
  await expect(footer).toContainText(`© ${year} · Criado por Fernando de Siqueira · ${EMAIL}`);
  await expect(footer.getByRole("link", { name: EMAIL })).toHaveAttribute(
    "href",
    `mailto:${EMAIL}`,
  );
}

// Erros de hidratação aparecem como erro de console ou exceção não tratada.
function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    // Falhas de rede (ex.: favicon) não são o que se testa aqui.
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
      errors.push(message.text());
    }
  });
  return errors;
}

for (const path of ["/", "/login"]) {
  test(`shows the footer at the bottom of ${path}`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(path);

    await expectFooter(page, new Date().getFullYear());
    await expectPinnedToViewport(page);
    expect(errors).toEqual([]);
  });

  test(`keeps the footer visible on ${path} in a short window`, async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 200 });
    await page.goto(path);

    await expectPinnedToViewport(page);
    await scrollToEnd(page);
    await expectPinnedToViewport(page);

    // O botão "Entrar" é o último elemento das duas páginas.
    const last = page.getByRole(path === "/" ? "link" : "button", { name: "Entrar" });
    const lastBox = await last.boundingBox();
    const footerBox = await page.getByRole("contentinfo").boundingBox();
    expect(lastBox!.y + lastBox!.height).toBeLessThanOrEqual(footerBox!.y);
  });
}

test("does not show the footer on the 404 page", async ({ page }) => {
  const response = await page.goto("/pagina-inexistente");

  expect(response!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
});

test("keeps the footer at the bottom while the dashboard is loading", async ({ page }) => {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/tasks", async (route) => {
    await released;
    await route.continue();
  });
  const listRequest = page.waitForRequest("**/api/tasks");

  await submitLogin(page, newEmail());
  await listRequest;
  await expect(page).toHaveURL(/\/dashboard$/);
  // O formulário de login já saiu da tela e a lista ainda não chegou.
  await expect(page.getByPlaceholder("voce@exemplo.com")).toBeHidden();
  await expect(page.getByText("Nenhuma task ainda.")).toBeHidden();

  await expectPinnedToViewport(page);

  release();
  await expect(page.getByText("Nenhuma task ainda.")).toBeVisible();
  await expectPinnedToViewport(page);
});

test("keeps the footer visible over a long task list without hiding the last task", async ({
  page,
  request,
}) => {
  const email = newEmail();
  const login = await request.post("/api/auth/login", { data: { email } });
  const { token } = await login.json();
  for (let i = 1; i <= 30; i++) {
    const created = await request.post("/api/tasks", {
      headers: { Authorization: `Bearer ${token}` },
      data: { title: `Task ${i}` },
    });
    expect(created.ok()).toBe(true);
  }

  await submitLogin(page, email);
  const removeButtons = page.getByRole("button", { name: /^Remover task/ });
  await expect(removeButtons).toHaveCount(30);

  // No topo: o rodapé já está visível, com a lista passando por trás dele.
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(removeButtons.last()).not.toBeInViewport();
  await expectPinnedToViewport(page);
  const background = await page
    .getByRole("contentinfo")
    .evaluate((footer) => getComputedStyle(footer).backgroundColor);
  expect(background).toBe(
    await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
  );

  await scrollToEnd(page);

  await expectPinnedToViewport(page);
  await expect(removeButtons.last()).toBeInViewport({ ratio: 1 });
  const lastBox = await removeButtons.last().boundingBox();
  const footerBox = await page.getByRole("contentinfo").boundingBox();
  expect(lastBox!.y + lastBox!.height).toBeLessThanOrEqual(footerBox!.y);
});

test("shows the footer on the dashboard", async ({ page }) => {
  const errors = collectErrors(page);
  await login(page);

  await expectFooter(page, new Date().getFullYear());
  await page.reload();
  await expectFooter(page, new Date().getFullYear());
  expect(errors).toEqual([]);
});

test("shows the browser year when it differs from the build year", async ({ page }) => {
  const errors = collectErrors(page);
  const year = new Date().getFullYear() + 3;
  await page.clock.setFixedTime(new Date(year, 0, 1, 12));

  await page.goto("/");

  await expectFooter(page, year);
  expect(errors).toEqual([]);
});

test("keeps the footer covered by an open modal", async ({ page }) => {
  await login(page);
  await expectPinnedToViewport(page);
  const box = await page.getByRole("contentinfo").boundingBox();
  await page.getByRole("button", { name: "Nova task" }).click();
  await expect(page.getByPlaceholder("Título da task")).toBeVisible();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;

  const hitsFooter = await page.evaluate(
    ([px, py]) => document.elementFromPoint(px, py)?.closest("footer") != null,
    [x, y],
  );
  expect(hitsFooter).toBe(false);

  // Clicar sobre a área do rodapé atinge o fundo do modal, que o fecha.
  await page.mouse.click(x, y);
  await expect(page.getByPlaceholder("Título da task")).toBeHidden();
});

test("wraps the footer without horizontal scroll on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");

  await expectFooter(page, new Date().getFullYear());
  await expectPinnedToViewport(page);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
