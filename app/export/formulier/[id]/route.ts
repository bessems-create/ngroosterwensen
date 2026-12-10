import { huidigeGebruiker } from "@/lib/auth";
import { bestandsnaam, exportPerMedewerker } from "@/lib/csv";
import { bestandRespons, foutRespons } from "@/lib/export-respons";
import { exportDetail } from "@/lib/formulieren";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const f = await exportDetail(await huidigeGebruiker(), id);
    return bestandRespons(exportPerMedewerker(f), "text/csv; charset=utf-8", `${bestandsnaam("roosterwensen", f.schooljaar, f.afkorting)}.csv`);
  } catch (e) {
    return foutRespons(e);
  }
}
