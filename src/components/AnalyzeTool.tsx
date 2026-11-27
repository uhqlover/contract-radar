"use client";

import { FileSearch, FlaskConical } from "lucide-react";
import { useRef, useState } from "react";
import { saveAnalysis } from "@/lib/db";
import { buildSingleRecord, nextFrame } from "@/lib/records";
import { SAMPLE_NEW } from "@/lib/samples";
import type { ExtractedDoc, SingleRecord } from "@/lib/types";
import { AnalysisResults } from "./AnalysisResults";
import { DocumentInput } from "./DocumentInput";
import { Spinner } from "./ui";

export function AnalyzeTool() {
  const [doc, setDoc] = useState<ExtractedDoc | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SingleRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  async function run() {
    if (!doc) return;
    setBusy(true);
    setNotice(null);
    await nextFrame();
    try {
      const rec = buildSingleRecord(doc);
      setResult(rec);
      try {
        await saveAnalysis(rec);
      } catch {
        setNotice("Résultat affiché mais non enregistré : le stockage local est indisponible.");
      }
      setTimeout(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      console.error(e);
      setNotice("L'analyse a échoué sur ce document.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <DocumentInput label="Document à analyser" doc={doc} onChange={(d) => { setDoc(d); setResult(null); }} />
      </div>
      <div className="flex flex-col items-center gap-3">
        <div className="flex flex-wrap justify-center gap-3">
          <button className="btn btn-primary !px-8 !py-3 text-base" disabled={!doc || busy} onClick={run}>
            <FileSearch size={18} /> Générer la fiche de synthèse
          </button>
          {!doc && (
            <button className="btn btn-ghost" onClick={() => setDoc(SAMPLE_NEW())}>
              <FlaskConical size={16} /> Essayer avec un exemple fictif
            </button>
          )}
        </div>
        {busy && <Spinner label="Analyse en cours…" />}
        {notice && <p role="alert" className="text-sm text-warn">{notice}</p>}
      </div>
      <div ref={ref} className="scroll-mt-24">
        {result && <AnalysisResults record={result} />}
      </div>
    </div>
  );
}
