// Prisma-configuratie. DATABASE_URL komt uit .env (zie .env.example).
// Migraties gebruiken bij voorkeur de directe verbinding (DATABASE_URL_UNPOOLED, zoals Neon die op Vercel zet),
// omdat een connection pooler niet goed samengaat met migraties.

import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL_UNPOOLED"] || process.env["DATABASE_URL"] || "",
  },
});
