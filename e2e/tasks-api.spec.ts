import { expect, test, type APIRequestContext } from "@playwright/test";

async function authHeaders(request: APIRequestContext) {
  const email = `e2e-api-${crypto.randomUUID()}@exemplo.com`;
  const login = await request.post("/api/auth/login", { data: { email } });
  const { token } = await login.json();

  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

// Buffer: o Playwright envia os bytes como estão, mesmo que não sejam JSON válido.
const invalidBodies = [
  ["is not JSON", "isso não é json", "Título é obrigatório"],
  ["is empty", "", "Título é obrigatório"],
  ["is null", "null", "Título é obrigatório"],
  ["has no title", "{}", "Título é obrigatório"],
  ["has a numeric title", '{"title":123}', "Título é obrigatório"],
  ["has an object title", '{"title":{}}', "Título é obrigatório"],
  ["has an array title", '{"title":["a"]}', "Título é obrigatório"],
  ["has a null title", '{"title":null}', "Título é obrigatório"],
  ["has an empty title", '{"title":""}', "Título é obrigatório"],
  ["has a blank title", '{"title":"   "}', "Título é obrigatório"],
  ["has a too long title", JSON.stringify({ title: "a".repeat(201) }), "Título muito longo"],
];

for (const [name, body, message] of invalidBodies) {
  test(`POST /api/tasks answers 400 when the body ${name}`, async ({ request }) => {
    const headers = await authHeaders(request);

    const response = await request.post("/api/tasks", { headers, data: Buffer.from(body) });

    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: message });
  });
}

test("POST /api/tasks answers 201 for a title at the max length", async ({ request }) => {
  const headers = await authHeaders(request);
  const title = "a".repeat(200);

  const response = await request.post("/api/tasks", {
    headers,
    data: { title: `  ${title}  ` },
  });

  expect(response.status()).toBe(201);
  expect(await response.json()).toMatchObject({ title, status: "TODO" });
});
