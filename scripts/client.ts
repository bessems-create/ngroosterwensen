// Prisma-client voor scripts die buiten Next.js draaien (seed, beheer).
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { databaseUrl } from "../lib/database-url";

export const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl() }) });
