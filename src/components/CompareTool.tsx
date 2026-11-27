"use client";

import { ArrowLeftRight, FlaskConical, Radar, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { saveAnalysis } from "@/lib/db";
import { buildCompareRecord, nextFrame } from "@/lib/records";
import { SAMPLE_NEW, SAMPLE_OLD } from "@/lib/samples";
import type { CompareRecord, ExtractedDoc } from "@/lib/types";
import { CompareResults } from "./CompareResults";
import { DocumentInput } from "./DocumentInput";
import { Spinner } from "./ui";

export function CompareTool() {
  const [a, setA] = useState<ExtractedDoc | null>(null);
  const [b, setB] = useState<ExtractedDoc | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CompareRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  async function run() {
    if (!a || !b) return;
    setBusy(true);
    setNotice(null);
    await nextFrame();
    try {
      const rec = buildCompareRecord(a, b);
      setResult(rec);
      try {
        await saveAnalysis(rec);
      } catch {
        setNotice("Résultat affiché mais non enregistré : le stockage local est indisponible (navigation privée ou stockage plein).");
      }
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      console.error(e);
      setNotice("La comparaison a échoué. Le document est peut-être trop volumineux ou mal extrait.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6">
      <div className="grid items-stretch gap-4 lg:grid-cols-[1fr_auto_1fr]">
        <DocumentInput label="Ancienne version" doc={a} onChange={(d) => { setA(d); setResult(null); }} tone="volt" />
        <div className="flex items-center justify-center">
          <button
            className="btn btn-ghost !rounded-full !p-3"
            onClick={() => { setA(b); setB(a); setResult(null); }}
            disabled={!a && !b}
            aria-label="Inverser les deux versions"
            title="Inverser les deux versions"
          >
            <ArrowLeftRight size={18} />
          </button>
        </div>
        <DocumentInput label="Nouvelle version" doc={b} onChange={(d) => { setB(d); setResult(null); }} />
      </div>

      <div className="flex flex-col items-center gap-3">
        <div className="flex flex-wrap justify-center gap-3">
          <button className="btn btn-primary !px-8 !py-3 text-base" disabled={!a || !b || busy} onClick={run}>
            <Radar size={18} /> Lancer la comparaison
          </button>
          {(a || b) && (
            <button className="btn btn-ghost" onClick={() => { setA(null); setB(null); setResult(null); }}>
              <RotateCcw size={16} /> Réinitialiser
            </button>
          )}
          {!a && !b && (
            <button className="btn btn-ghost" onClick={() => { setA(SAMPLE_OLD()); setB(SAMPLE_NEW()); }}>
              <FlaskConical size={16} /> Essayer avec un exemple fictif
            </button>
          )}
        </div>
        {!a || !b ? <p className="text-sm text-mute">Importez les deux versions pour lancer la comparaison.</p> : null}
        {busy && <Spinner label="Comparaison en cours…" />}
        {notice && <p role="alert" className="text-sm text-warn">{notice}</p>}
      </div>

      <div ref={resultRef} className="scroll-mt-24">
        {result && <CompareResults record={result} />}
      </div>
    </div>
  );
}
