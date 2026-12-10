import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { databaseUrl } from "./database-url";

export function maakPrismaClient(connectionString = databaseUrl()) {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

const globaal = globalThis as unknown as { prisma?: PrismaClient };

/** Eén gedeelde client per serverproces (ook tijdens hot reload in ontwikkeling). */
export const prisma: PrismaClient = globaal.prisma ?? maakPrismaClient();
globaal.prisma = prisma;

export type Db = PrismaClient;
