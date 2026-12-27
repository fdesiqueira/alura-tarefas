import { rmSync } from "node:fs";
import { execSync } from "node:child_process";

// Recria o banco exclusivo dos testes E2E. Nunca toca no dev.db.
if (process.env.DATABASE_URL !== "file:./e2e.db") {
  throw new Error("e2e-db.mjs só roda com DATABASE_URL=file:./e2e.db");
}

rmSync("src/backend/prisma/e2e.db", { force: true });
rmSync("src/backend/prisma/e2e.db-journal", { force: true });
execSync("npx prisma migrate deploy --schema=src/backend/prisma/schema.prisma", {
  stdio: "inherit",
});
