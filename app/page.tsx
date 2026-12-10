import { redirect } from "next/navigation";
import { huidigeGebruiker, START_PAGINA } from "@/lib/auth";

export default async function Home() {
  const g = await huidigeGebruiker();
  redirect(g ? START_PAGINA[g.rol] : "/inloggen");
}
