/** Postgres-verbinding uit DATABASE_URL (zie .env.example). */
export function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL ontbreekt. Kopieer .env.example naar .env en vul de Postgres-verbinding in.");
  return url;
}
