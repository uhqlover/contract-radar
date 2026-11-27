"use client";

import { BellRing, CalendarClock, ExternalLink, GitCompareArrows, History, Plus, Radar, Save, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { deleteWatch, listWatches, newId, onDbChange, saveAnalysis, saveWatch } from "@/lib/db";
import { buildCompareRecord, nextFrame, toStored } from "@/lib/records";
import type { CompareRecord, ExtractedDoc, WatchEntry } from "@/lib/types";
import { DocumentInput } from "./DocumentInput";
import { EmptyState, formatDate, Spinner } from "./ui";

const DAY = 86_400_000;

function validUrl(u: string): string | null {
  try {
    const url = new URL(u.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function WatchView() {
  const [items, setItems] = useState<WatchEntry[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    try {
      setItems(await listWatches());
    } catch {
      setItems([]);
    }
    setNow(Date.now());
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    return onDbChange(() => void load());
  }, [load]);

  if (items === null) return <div className="py-16 text-center"><Spinner label="Chargement…" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold">Documents suivis ({items.length})</h2>
        <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)} aria-expanded={showForm}>
          {showForm ? <X size={16} /> : <Plus size={16} />} {showForm ? "Annuler" : "Suivre un document"}
        </button>
      </div>
      {showForm && <WatchForm onDone={() => setShowForm(false)} />}
      {items.length === 0 && !showForm ? (
        <EmptyState icon={<Radar size={28} />} title="Aucun document suivi">
          Enregistrez l&apos;adresse d&apos;une page de CGU ou de CGV et une version de référence. Quand le service annonce une mise à jour,
          importez la nouvelle version : elle sera comparée à la référence.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-4">
          {items.map((w) => (
            <WatchCard key={w.id} w={w} now={now} />
          ))}
        </ul>
      )}
    </div>
  );
}

function WatchForm({ onDone }: { onDone: () => void }) {
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [intervalDays, setIntervalDays] = useState(30);
  const [note, setNote] = useState("");
  const [ref, setRef] = useState<ExtractedDoc | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const u = validUrl(url);
    if (!label.trim()) return setError("Donnez un nom à ce document (ex. « CGU de mon opérateur »).");
    if (!u) return setError("Adresse invalide. Elle doit commencer par https:// ou http://");
    const now = Date.now();
    try {
      await saveWatch({
        id: newId(),
        label: label.trim().slice(0, 120),
        url: u,
        note: note.trim().slice(0, 1000),
        intervalDays,
        createdAt: now,
        lastCheckedAt: ref ? now : undefined,
        reference: ref ? { ...toStored(ref), savedAt: now } : undefined,
        history: [],
      });
      onDone();
    } catch {
      setError("Enregistrement impossible : stockage local indisponible.");
    }
  }

  return (
    <form onSubmit={submit} className="card animate-rise grid gap-5 p-5 lg:grid-cols-2" noValidate>
      <div className="space-y-4">
        <div>
          <label htmlFor="w-label" className="mb-1.5 block text-sm font-medium">Nom du document *</label>
          <input id="w-label" className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="CGU de mon fournisseur d'accès" maxLength={120} />
        </div>
        <div>
          <label htmlFor="w-url" className="mb-1.5 block text-sm font-medium">Adresse de la page *</label>
          <input id="w-url" className="input font-mono text-base sm:text-sm" type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://exemple.com/cgu" />
          <p className="mt-1.5 text-xs text-mute">Conservée comme référence uniquement. Le site ne visite pas cette page.</p>
        </div>
        <div>
          <label htmlFor="w-int" className="mb-1.5 block text-sm font-medium">Rappel de revérification</label>
          <select id="w-int" className="input" value={intervalDays} onChange={(e) => setIntervalDays(Number(e.target.value))}>
            <option value={7}>Toutes les semaines</option>
            <option value={30}>Tous les mois</option>
            <option value={90}>Tous les trimestres</option>
            <option value={365}>Tous les ans</option>
          </select>
          <p className="mt-1.5 text-xs text-mute">Affiché ici lors de vos visites. Aucune notification ni vérification automatique.</p>
        </div>
        <div>
          <label htmlFor="w-note" className="mb-1.5 block text-sm font-medium">Note (facultatif)</label>
          <textarea id="w-note" className="input min-h-20" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Ex. : contrat souscrit le 12/03, échéance annuelle" />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <DocumentInput label="Version de référence (facultatif)" doc={ref} onChange={setRef} />
        {error && <p role="alert" className="text-sm text-crit">{error}</p>}
        <button type="submit" className="btn btn-primary self-end">
          <Save size={16} /> Enregistrer
        </button>
      </div>
    </form>
  );
}

function WatchCard({ w, now }: { w: WatchEntry; now: number }) {
  const [mode, setMode] = useState<"idle" | "reference" | "compare">("idle");
  const [doc, setDoc] = useState<ExtractedDoc | null>(null);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<CompareRecord | null>(null);

  const base = w.lastCheckedAt ?? w.createdAt;
  const due = now > 0 && now - base > w.intervalDays * DAY;
  const nextDate = base + w.intervalDays * DAY;

  async function setReference(d: ExtractedDoc | CompareRecord["docB"]) {
    const t = Date.now();
    await saveWatch({ ...w, reference: { ...toStored(d), savedAt: t }, lastCheckedAt: t });
    setMode("idle");
    setDoc(null);
    setLast(null);
  }

  async function compare() {
    if (!doc || !w.reference) return;
    setBusy(true);
    await nextFrame();
    try {
      const rec = buildCompareRecord(w.reference, doc, w.id);
      rec.name = `${w.label} — ${formatDate(w.reference.savedAt)} → ${formatDate(rec.createdAt)}`;
      await saveAnalysis(rec);
      await saveWatch({
        ...w,
        lastCheckedAt: rec.createdAt,
        history: [{ analysisId: rec.id, date: rec.createdAt, critical: rec.stats.critical, total: rec.changes.length }, ...w.history].slice(0, 50),
      });
      setLast(rec);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (window.confirm(`Ne plus suivre « ${w.label} » ? La référence enregistrée sera supprimée (les comparaisons restent dans la bibliothèque).`)) await deleteWatch(w.id);
  }

  return (
    <li className="card min-w-0 overflow-hidden">
      <div className="flex flex-col gap-4 p-5 md:flex-row md:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-semibold">{w.label}</h3>
            {!w.reference ? (
              <span className="rounded-full border border-warn/35 bg-warn/10 px-2 py-0.5 text-xs text-warn">Référence manquante</span>
            ) : due ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-warn/35 bg-warn/10 px-2 py-0.5 text-xs text-warn">
                <BellRing size={12} /> Revérification conseillée
              </span>
            ) : null}
          </div>
          <a href={w.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 inline-flex max-w-full items-center gap-1.5 truncate font-mono text-xs text-cyan hover:underline">
            <span className="truncate">{w.url}</span> <ExternalLink size={12} className="shrink-0" />
          </a>
          {w.note && <p className="mt-2 text-sm text-soft">{w.note}</p>}
          <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs text-mute sm:grid-cols-3">
            <div><dt className="inline">Référence : </dt><dd className="inline text-soft">{w.reference ? `${w.reference.name} (${formatDate(w.reference.savedAt)})` : "aucune"}</dd></div>
            <div><dt className="inline">Dernière comparaison manuelle : </dt><dd className="inline text-soft">{w.history[0] ? formatDate(w.history[0].date) : "jamais"}</dd></div>
            <div className="inline-flex items-center gap-1"><CalendarClock size={12} /><dt className="inline">Rappel : </dt><dd className="inline text-soft">{new Date(nextDate).toLocaleDateString("fr-FR")}</dd></div>
          </dl>
        </div>
        <div className="flex flex-wrap gap-2">
          {w.reference ? (
            <button className="btn btn-primary !py-2 text-sm" onClick={() => { setMode(mode === "compare" ? "idle" : "compare"); setDoc(null); setLast(null); }}>
              <GitCompareArrows size={15} /> Comparer une nouvelle version
            </button>
          ) : null}
          <button className="btn btn-ghost !py-2 text-sm" onClick={() => { setMode(mode === "reference" ? "idle" : "reference"); setDoc(null); }}>
            <Save size={15} /> {w.reference ? "Remplacer la référence" : "Ajouter la référence"}
          </button>
          <button className="btn btn-danger !py-2 text-sm" onClick={remove} aria-label={`Ne plus suivre ${w.label}`}>
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {mode !== "idle" && (
        <div className="space-y-4 border-t border-line bg-ink-900/40 p-5">
          <p className="text-sm text-soft">
            Ouvrez la page dans un nouvel onglet, puis copiez son texte (Ctrl/Cmd+A puis Ctrl/Cmd+C) ou enregistrez-la en PDF via l&apos;impression du navigateur, et importez-la ici.
          </p>
          <DocumentInput label={mode === "reference" ? "Nouvelle référence" : "Version actuelle"} doc={doc} onChange={setDoc} />
          <div className="flex flex-wrap justify-end gap-2">
            {mode === "reference" ? (
              <button className="btn btn-primary" disabled={!doc} onClick={() => doc && setReference(doc)}>
                <Save size={16} /> Enregistrer comme référence
              </button>
            ) : (
              <button className="btn btn-primary" disabled={!doc || busy} onClick={compare}>
                <Radar size={16} /> Comparer à la référence
              </button>
            )}
          </div>
          {busy && <Spinner label="Comparaison en cours…" />}
          {last && (
            <div className="animate-rise rounded-xl bg-ink-700/60 p-4">
              <p className="font-semibold">
                {last.changes.length === 0 ? "Aucune différence détectée avec la référence." : `${last.changes.length} changement(s) détecté(s), dont ${last.stats.critical} critique(s) et ${last.stats.watch} à surveiller.`}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/resultat?id=${last.id}`} className="btn btn-ghost !py-2 text-sm">Voir le détail</Link>
                {last.changes.length > 0 && (
                  <button className="btn btn-ghost !py-2 text-sm" onClick={() => setReference(last.docB)}>
                    Faire de cette version la nouvelle référence
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {w.history.length > 0 && (
        <details className="border-t border-line">
          <summary className="flex cursor-pointer items-center gap-2 px-5 py-3 text-sm text-mute hover:text-text">
            <History size={14} /> Historique des comparaisons ({w.history.length})
          </summary>
          <ul className="space-y-1 px-5 pb-4 text-sm">
            {w.history.map((h) => (
              <li key={h.analysisId} className="flex flex-wrap items-center gap-3">
                <span className="text-xs text-mute">{formatDate(h.date)}</span>
                <span className="text-soft">{h.total} changement(s)</span>
                {h.critical > 0 && <span className="text-crit">{h.critical} critique(s)</span>}
                <Link className="text-cyan hover:underline" href={`/resultat?id=${h.analysisId}`}>ouvrir</Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}
