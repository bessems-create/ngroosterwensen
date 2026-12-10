import { execSync } from "node:child_process";
import pg from "pg";

/** Verse testdatabase (TEST_DATABASE_URL, los van de gewone database) met alle migraties. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL ontbreekt (zie .env.example).");
  if (url === process.env.DATABASE_URL) throw new Error("TEST_DATABASE_URL moet een andere database zijn dan DATABASE_URL.");

  // Leeg schema, zodat elke testrun met een schone database begint.
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  await client.query("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;");
  await client.end();

  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: "" },
    stdio: "ignore",
  });
}
