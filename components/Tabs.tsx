import Link from "next/link";

export function Tabs({ tabs, actief }: { tabs: { sleutel: string; label: string; aantal?: number; href: string }[]; actief: string }) {
  return (
    <nav aria-label="Tabbladen" className="border-b border-slate-200">
      <ul className="-mb-px flex gap-1 overflow-x-auto">
        {tabs.map((t) => {
          const is = t.sleutel === actief;
          return (
            <li key={t.sleutel}>
              <Link href={t.href} aria-current={is ? "page" : undefined}
                className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium ${is ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
                {t.label}
                {t.aantal != null && <span className="rounded-full bg-slate-100 px-2 text-xs text-slate-700">{t.aantal}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
