"use client";

import { ArrowLeft, FileQuestion } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getAnalysis } from "@/lib/db";
import type { AnalysisRecord } from "@/lib/types";
import { AnalysisResults } from "./AnalysisResults";
import { CompareResults } from "./CompareResults";
import { EmptyState, Spinner } from "./ui";

export function ResultView() {
  const [state, setState] = useState<{ status: "loading" | "missing" | "ok"; record?: AnalysisRecord }>({ status: "loading" });

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState({ status: "missing" });
      return;
    }
    getAnalysis(id)
      .then((r) => setState(r ? { status: "ok", record: r } : { status: "missing" }))
      .catch(() => setState({ status: "missing" }));
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
      <Link href="/bibliotheque" className="inline-flex items-center gap-2 text-sm text-soft hover:text-cyan-soft">
        <ArrowLeft size={16} /> Retour à la bibliothèque
      </Link>
      {state.status === "loading" && <div className="py-16 text-center"><Spinner label="Chargement de l'analyse…" /></div>}
      {state.status === "missing" && (
        <EmptyState icon={<FileQuestion size={28} />} title="Analyse introuvable">
          Cette analyse n&apos;existe pas (ou plus) sur cet appareil. Les analyses sont stockées localement : elles ne sont pas accessibles depuis un autre navigateur ou appareil.
        </EmptyState>
      )}
      {state.status === "ok" && state.record && (state.record.type === "compare" ? <CompareResults record={state.record} /> : <AnalysisResults record={state.record} />)}
    </div>
  );
}
