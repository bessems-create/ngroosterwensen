import { verschillen, wijzigingenTekst, type Rooster } from "@/lib/rooster";
import { Legenda, RoosterRaster } from "./RoosterRaster";
import { datumTijd } from "@/lib/format";

interface Props {
  origineel: Rooster;
  aangepast: Rooster | null;
  aangepastDoor?: string | null;
  aangepastOp?: Date | null;
}

/** Origineel en aangepaste versie naast elkaar, met gemarkeerde verschillen. */
export function RoosterVergelijking({ origineel, aangepast, aangepastDoor, aangepastOp }: Props) {
  const diff = verschillen(origineel, aangepast);
  const lijst = wijzigingenTekst(origineel, aangepast);
  return (
    <div className="space-y-4">
      <Legenda metGewijzigd={!!aangepast} />
      <div className={`grid gap-6 ${aangepast ? "lg:grid-cols-2" : ""}`}>
        <RoosterRaster titel="Origineel (voorkeuren medewerker)" rooster={origineel} />
        {aangepast && (
          <div>
            <RoosterRaster titel="Aangepast door schoolleider" rooster={aangepast} gewijzigd={diff} />
            {aangepastOp && (
              <p className="mt-1 text-xs text-slate-500">
                Aangepast door {aangepastDoor ?? "onbekend"} op {datumTijd(aangepastOp)}
              </p>
            )}
          </div>
        )}
      </div>
      {aangepast && lijst.length > 0 && (
        <div className="text-sm">
          <h4 className="font-medium">Wijzigingen ({lijst.length})</h4>
          <ul className="mt-1 flex flex-wrap gap-2">
            {lijst.map((t) => (
              <li key={t} className="rounded bg-fuchsia-50 px-2 py-0.5 text-fuchsia-900">{t}</li>
            ))}
          </ul>
        </div>
      )}
      {!aangepast && <p className="text-sm text-slate-500">Er is geen aangepaste versie.</p>}
    </div>
  );
}
