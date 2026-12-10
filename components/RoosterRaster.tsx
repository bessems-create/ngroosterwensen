"use client";

import { celIndex, DAGEN, PRIORITEIT_LABEL, UREN, type Prioriteit, type Rooster } from "@/lib/rooster";

const CEL_KLASSE: Record<Prioriteit, string> = {
  0: "bg-white text-slate-400",
  1: "bg-p1 text-p1-tekst",
  2: "bg-p2 text-p2-tekst patroon-2",
  3: "bg-p3 text-p3-tekst patroon-3",
};

interface Props {
  titel: string;
  rooster: Rooster;
  /** Als gezet, is het raster bewerkbaar en wordt dit aangeroepen met de index van de aangeklikte cel. */
  onKlik?: (index: number) => void;
  /** Cellen die anders zijn dan de andere versie; worden gemarkeerd. */
  gewijzigd?: Set<number>;
  /** Mag een leeg vakje nog gevuld worden? (limiet) */
  magVullen?: boolean;
}

export function RoosterRaster({ titel, rooster, onKlik, gewijzigd, magVullen = true }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[19rem] border-separate border-spacing-1 text-center">
        <caption className="mb-1 text-left text-sm font-semibold">{titel}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-20 text-left text-xs font-medium text-slate-500">
              <span className="sr-only">Dag</span>
            </th>
            {UREN.map((u) => (
              <th key={u} scope="col" className="text-xs font-medium text-slate-500">
                <span className="sr-only">Uur </span>
                {u}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAGEN.map((dag, d) => (
            <tr key={dag}>
              <th scope="row" className="pr-1 text-left text-sm font-medium">
                <span className="sm:hidden">{dag.slice(0, 2)}</span>
                <span className="hidden sm:inline">{dag}</span>
              </th>
              {UREN.map((uur) => {
                const i = celIndex(d + 1, uur);
                const p = rooster[i];
                const isGewijzigd = gewijzigd?.has(i) ?? false;
                const label =
                  `${dag} uur ${uur}: ` +
                  (p === 0 ? "leeg" : `prioriteit ${p}, ${PRIORITEIT_LABEL[p].toLowerCase()}`) +
                  (isGewijzigd ? " (gewijzigd)" : "");
                const klasse =
                  `relative h-10 w-full min-w-9 rounded-md border text-base font-semibold ${CEL_KLASSE[p]} ` +
                  (isGewijzigd ? "border-fuchsia-700 ring-2 ring-fuchsia-700" : "border-slate-300");
                const inhoud = (
                  <>
                    {p === 0 ? "" : p}
                    {isGewijzigd && (
                      <span aria-hidden="true" className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-fuchsia-700 text-[10px] leading-none text-white">
                        ✎
                      </span>
                    )}
                  </>
                );
                return (
                  <td key={uur} className="p-0">
                    {onKlik ? (
                      <button
                        type="button"
                        aria-label={label}
                        title={label}
                        onClick={() => onKlik(i)}
                        aria-disabled={p === 0 && !magVullen}
                        className={`${klasse} cursor-pointer hover:brightness-95 ${p === 0 && !magVullen ? "cursor-not-allowed opacity-60" : ""}`}
                      >
                        {inhoud}
                      </button>
                    ) : (
                      <div role="img" aria-label={label} title={label} className={`${klasse} flex items-center justify-center`}>
                        {inhoud}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Legenda({ metGewijzigd = false }: { metGewijzigd?: boolean }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Legenda">
      {([1, 2, 3] as const).map((p) => (
        <li key={p} className="flex items-center gap-2">
          <span aria-hidden="true" className={`flex h-6 w-6 items-center justify-center rounded border border-slate-300 font-semibold ${CEL_KLASSE[p]}`}>
            {p}
          </span>
          {p}. {PRIORITEIT_LABEL[p]}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="h-6 w-6 rounded border border-slate-300 bg-white" />
        Leeg
      </li>
      {metGewijzigd && (
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="relative h-6 w-6 rounded border border-fuchsia-700 ring-2 ring-fuchsia-700">
            <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-fuchsia-700 text-[9px] text-white">✎</span>
          </span>
          Gewijzigd door schoolleider
        </li>
      )}
    </ul>
  );
}
