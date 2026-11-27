"use client";

import { BookMarked, ExternalLink, FileSearch, GitCompareArrows, MessageSquareText, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { deleteAnalysis, listAnalyses, onDbChange, storageEstimate, wipeEverything } from "@/lib/db";
import type { AnalysisRecord } from "@/lib/types";
import { EmptyState, formatBytes, formatDate, Spinner } from "./ui";

export function LibraryView() {
  const [items, setItems] = useState<AnalysisRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState<"all" | "compare" | "single">("all");
  const [usage, setUsage] = useState<number | undefined>();

  const load = useCallback(async () => {
    try {
      setItems(await listAnalyses());
      setUsage((await storageEstimate()).bytes);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Stockage local indisponible.");
      setItems([]);
    }
  }, []);

  useEffect(() => {
    // Chargement initial depuis IndexedDB, puis mise à jour à chaque modification.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    return onDbChange(() => void load());
  }, [load]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (items ?? []).filter((r) => (type === "all" || r.type === type) && (!needle || r.name.toLowerCase().includes(needle)));
  }, [items, q, type]);

  async function remove(r: AnalysisRecord) {
    if (!window.confirm(`Supprimer définitivement « ${r.name} » de cet appareil ?`)) return;
    await deleteAnalysis(r.id);
  }
  async function wipe() {
    if (!window.confirm("Supprimer TOUT l'historique, les surveillances et les préférences enregistrés sur cet appareil ? Cette action est irréversible.")) return;
    await wipeEverything();
  }

  if (items === null) return <div className="py-16 text-center"><Spinner label="Chargement de la bibliothèque…" /></div>;

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-lg border border-crit/35 bg-crit/[0.08] p-3 text-sm text-[#ff9fb0]">{error}</p>}
      <div className="card flex flex-col gap-3 p-3 md:flex-row md:items-center">
        <div className="relative md:w-80">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" aria-hidden="true" />
          <input className="input !py-2 !pl-9 text-base sm:text-sm" placeholder="Rechercher un document" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un document" />
        </div>
        <label className="sr-only" htmlFor="type-filter">Type d&apos;analyse</label>
        <select id="type-filter" className="input !w-auto !py-2 text-base sm:text-sm" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
          <option value="all">Toutes les analyses</option>
          <option value="compare">Comparaisons</option>
          <option value="single">Fiches de synthèse</option>
        </select>
        <p className="text-xs text-mute md:ml-auto">
          {items.length} analyse(s){usage !== undefined ? ` · ${formatBytes(usage)} utilisés sur cet appareil` : ""}
        </p>
        <button className="btn btn-danger !py-2 text-sm" onClick={wipe} disabled={!items.length}>
          <Trash2 size={15} /> Tout supprimer
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={<BookMarked size={28} />} title="Votre bibliothèque est vide">
          Les comparaisons et fiches de synthèse que vous lancez sont enregistrées ici, sur votre appareil uniquement.
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/comparer" className="btn btn-primary">Comparer deux versions</Link>
            <Link href="/analyser" className="btn btn-ghost">Analyser un contrat</Link>
          </div>
        </EmptyState>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-mute">Aucune analyse ne correspond à cette recherche.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3">
          {filtered.map((r) => {
            const isCmp = r.type === "compare";
            const total = isCmp ? r.changes.length : r.stats.attention;
            const crit = isCmp ? r.stats.critical : r.stats.critical;
            return (
              <li key={r.id} className="card card-hover flex min-w-0 flex-col gap-4 p-4 md:flex-row md:items-center">
                <div className={`hidden rounded-full p-2.5 md:block ${"bg-ink-700 text-soft"}`}>
                  {isCmp ? <GitCompareArrows size={22} /> : <FileSearch size={22} />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-mute">{isCmp ? "Comparaison" : "Fiche de synthèse"} · {formatDate(r.createdAt)}</p>
                  <p className="mt-1 truncate font-semibold" title={r.name}>{r.name}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-ink-700 px-2 py-0.5 text-soft">
                      {isCmp ? `${total} modification(s) détectée(s)` : `${r.stats.identified}/${r.fields.length} rubriques · ${total} point(s) d'attention`}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 ${crit ? "border-crit/35 bg-crit/10 text-crit" : "border-line text-mute"}`}>
                      {crit} critique(s)
                    </span>
                    {isCmp && r.stats.watch > 0 && <span className="rounded-full border border-warn/35 bg-warn/10 px-2 py-0.5 text-warn">{r.stats.watch} à surveiller</span>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/resultat?id=${r.id}`} className="btn btn-ghost !py-2 text-sm">
                    <ExternalLink size={15} /> Ouvrir
                  </Link>
                  <Link href={`/assistant?id=${r.id}`} className="btn btn-ghost !py-2 text-sm" aria-label={`Interroger l'assistant sur ${r.name}`}>
                    <MessageSquareText size={15} />
                  </Link>
                  <button className="btn btn-danger !py-2 text-sm" onClick={() => remove(r)} aria-label={`Supprimer ${r.name}`}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
