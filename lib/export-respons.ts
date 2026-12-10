import "server-only";
import { Geweigerd, NietGevonden } from "@/lib/fouten";

export function bestandRespons(inhoud: string | Buffer, type: string, naam: string): Response {
  return new Response(typeof inhoud === "string" ? inhoud : new Uint8Array(inhoud), {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `attachment; filename="${naam}"`,
      "Cache-Control": "no-store",
    },
  });
}

export function foutRespons(e: unknown): Response {
  if (e instanceof Geweigerd) return new Response(e.message, { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  if (e instanceof NietGevonden) return new Response(e.message, { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  throw e;
}
