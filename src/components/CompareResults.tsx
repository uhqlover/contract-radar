"use client";

import { Download, MessageSquareText, Search, SearchCheck } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatRef } from "@/lib/text";
import type { ChangeKind, CompareRecord, Severity } from "@/lib/types";
import { ChangeCard } from "./ChangeCard";
import { EmptyState, formatDate, LegalNotice, SEVERITY, Stat } from "./ui";

const SEV_ORDER: Severity[] = ["critical", "watch", "info"];
const SEV_DESC: Record<Severity, string> = {
  critical: "Conséquences financières ou contractuelles potentiellement importantes.",
  watch: "Changements qui méritent une vérification attentive.",
  info: "Modifications rédactionnelles ou apparemment mineures.",
};

export function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildReport(r: CompareRecord): string {
  const lines = [
    "CONTRACT RADAR — Rapport de comparaison",
    `Date : ${formatDate(r.createdAt)}`,
    `Ancienne version : ${r.docA.name}`,
    `Nouvelle version : ${r.docB.name}`,
    `Changements : ${r.changes.length} (critiques ${r.stats.critical}, à surveiller ${r.stats.watch}, informatifs ${r.stats.info})`,
    "",
    "AVERTISSEMENT : analyse automatique indicative, sans valeur juridique. Vérifiez chaque extrait dans les documents originaux.",
    "",
  ];
  for (const sev of SEV_ORDER) {
    const list = r.changes.filter((c) => c.severity === sev);
    if (!list.length) continue;
    lines.push(`=== ${SEVERITY[sev].label.toUpperCase()} (${list.length}) ===`, "");
    for (const c of list) {
      lines.push(`# ${c.title} [${c.kind}] — confiance ${c.confidence}`);
      if (c.oldText) lines.push(`  AVANT (${formatRef(c.oldRef)}) : ${c.oldText}`);
      if (c.newText) lines.push(`  APRÈS (${formatRef(c.newRef)}) : ${c.newText}`);
      for (const f of c.findings) lines.push(`  - ${f.label} : ${f.explanation}`);
      lines.push("");
    }
  }
  return lines.join("\n");
}

export function CompareResults({ record }: { record: CompareRecord }) {
  const [sev, setSev] = useState<Severity | "all">("all");
  const [kind, setKind] = useState<ChangeKind | "all">("all");
  const [q, setQ] = useState("");
  const { stats } = record;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return record.changes.filter(
      (c) =>
        (sev === "all" || c.severity === sev) &&
        (kind === "all" || c.kind === kind) &&
        (!needle || `${c.title} ${c.oldText ?? ""} ${c.newText ?? ""}`.toLowerCase().includes(needle)),
    );
  }, [record.changes, sev, kind, q]);

  const grouped = SEV_ORDER.map((s) => ({ s, items: filtered.filter((c) => c.severity === s) })).filter((g) => g.items.length);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Résultat de la comparaison</p>
          <h2 className="mt-1 font-display text-2xl font-semibold">
            {record.docA.name} <span className="text-mute">→</span> {record.docB.name}
          </h2>
          <p className="mt-1 text-sm text-mute">Analysé le {formatDate(record.createdAt)} · enregistré dans votre bibliothèque locale</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/assistant?id=${record.id}`} className="btn btn-ghost">
            <MessageSquareText size={16} /> Poser une question
          </Link>
          <button className="btn btn-ghost" onClick={() => downloadText(`contract-radar-comparaison-${new Date(record.createdAt).toISOString().slice(0, 10)}.txt`, buildReport(record))}>
            <Download size={16} /> Exporter le rapport
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Critiques" value={stats.critical} tone="text-crit" />
        <Stat label="À surveiller" value={stats.watch} tone="text-warn" />
        <Stat label="Informatifs" value={stats.info} tone="text-info" />
        <Stat label="Ajouts / suppr." value={`${stats.added} / ${stats.removed}`} />
        <Stat label="Modifiés" value={stats.modified} />
        <Stat label="Texte inchangé" value={`${Math.round(stats.similarity * 100)} %`} tone="text-cyan" />
      </div>

      <LegalNotice />

      {record.changes.length === 0 ? (
        <EmptyState icon={<SearchCheck size={28} />} title="Aucune différence détectée">
          Les deux versions ont le même texte, à la mise en forme près (espaces, casse, accents). Vérifiez que vous avez bien importé deux versions différentes.
        </EmptyState>
      ) : (
        <>
          <div className="card flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrer par importance">
              {(["all", ...SEV_ORDER] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSev(s)}
                  aria-pressed={sev === s}
                  className={`rounded-full px-3.5 py-1.5 text-sm ${sev === s ? "bg-text text-black" : "bg-ink-700 text-soft hover:text-text"}`}
                >
                  {s === "all" ? `Tout (${record.changes.length})` : `${SEVERITY[s].label} (${stats[s]})`}
                </button>
              ))}
            </div>
            <label className="sr-only" htmlFor="kind-filter">Type de modification</label>
            <select id="kind-filter" className="input !w-auto !py-1.5 text-base sm:text-sm" value={kind} onChange={(e) => setKind(e.target.value as ChangeKind | "all")}>
              <option value="all">Tous les types</option>
              <option value="modified">Modifications</option>
              <option value="added">Ajouts</option>
              <option value="removed">Suppressions</option>
              <option value="moved">Déplacements</option>
            </select>
            <div className="relative lg:ml-auto lg:w-72">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" aria-hidden="true" />
              <input className="input !py-1.5 !pl-9 text-base sm:text-sm" placeholder="Rechercher dans les changements" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher dans les changements" />
            </div>
          </div>

          {grouped.length === 0 && <p className="text-center text-sm text-mute">Aucun changement ne correspond à ces filtres.</p>}
          {grouped.map(({ s, items }) => (
            <section key={s} aria-labelledby={`sev-${s}`} className="space-y-3">
              <div className="flex flex-wrap items-baseline gap-3">
                <h3 id={`sev-${s}`} className={`font-display text-xl font-semibold ${SEVERITY[s].text}`}>
                  {SEVERITY[s].label} <span className="text-base font-normal text-mute">{items.length}</span>
                </h3>
                <p className="text-sm text-mute">{SEV_DESC[s]}</p>
              </div>
              <div className="space-y-3">
                {items.map((c, i) => (
                  <ChangeCard key={c.id} change={c} index={i} />
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
