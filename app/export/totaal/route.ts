import { SCHOOLJAAR } from "@/lib/config";
import { huidigeGebruiker } from "@/lib/auth";
import { bestandsnaam, exportTotaal } from "@/lib/csv";
import { bestandRespons, foutRespons } from "@/lib/export-respons";
import { alleDetails } from "@/lib/formulieren";
import { exportTotaalXlsx } from "@/lib/xlsx";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const lijst = await alleDetails(await huidigeGebruiker());
    const naam = bestandsnaam("roosterwensen", SCHOOLJAAR, "totaal");
    if (new URL(req.url).searchParams.get("formaat") === "xlsx") {
      return bestandRespons(await exportTotaalXlsx(lijst), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", `${naam}.xlsx`);
    }
    return bestandRespons(exportTotaal(lijst), "text/csv; charset=utf-8", `${naam}.csv`);
  } catch (e) {
    return foutRespons(e);
  }
}
