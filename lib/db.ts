import "server-only";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

export function maakPrismaClient(url = process.env.DATABASE_URL ?? "file:./dev.db") {
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });
}

const globaal = globalThis as unknown as { prisma?: PrismaClient };

/** Eén gedeelde client (ook tijdens hot reload in ontwikkeling). */
export const prisma: PrismaClient = globaal.prisma ?? maakPrismaClient();
if (process.env.NODE_ENV !== "production") globaal.prisma = prisma;

export type Db = PrismaClient;
