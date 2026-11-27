"use client";

import { CircleHelp, Download, MessageSquareText, Quote } from "lucide-react";
import Link from "next/link";
import { formatRef } from "@/lib/text";
import type { SingleRecord } from "@/lib/types";
import { downloadText } from "./CompareResults";
import { formatDate, LegalNotice, RefTag, SeverityBadge, Stat } from "./ui";

function buildReport(r: SingleRecord) {
  const out = ["CONTRACT RADAR — Fiche de synthèse", `Document : ${r.doc.name}`, `Date : ${formatDate(r.createdAt)}`, "", "AVERTISSEMENT : extraction automatique indicative, sans valeur juridique.", ""];
  for (const f of r.fields) {
    out.push(`## ${f.label} : ${f.value ?? "Information non identifiée"}`);
    for (const e of f.excerpts) out.push(`  « ${e.text} » (${formatRef(e.ref)})`);
    out.push("");
  }
  out.push("## Points d'attention");
  for (const a of r.attention) out.push(`- ${a.label} : ${a.explanation}\n  « ${a.excerpt.text} » (${formatRef(a.excerpt.ref)})`);
  return out.join("\n");
}

export function AnalysisResults({ record }: { record: SingleRecord }) {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Fiche de synthèse</p>
          <h2 className="mt-1 font-display text-2xl font-semibold">{record.doc.name}</h2>
          <p className="mt-1 text-sm text-mute">Analysé le {formatDate(record.createdAt)} · enregistré dans votre bibliothèque locale</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/assistant?id=${record.id}`} className="btn btn-ghost">
            <MessageSquareText size={16} /> Poser une question
          </Link>
          <button className="btn btn-ghost" onClick={() => downloadText(`contract-radar-synthese-${new Date(record.createdAt).toISOString().slice(0, 10)}.txt`, buildReport(record))}>
            <Download size={16} /> Exporter la fiche
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Rubriques identifiées" value={`${record.stats.identified} / ${record.fields.length}`} tone="text-cyan" />
        <Stat label="Points d'attention" value={record.stats.attention} tone="text-warn" />
        <Stat label="Dont critiques" value={record.stats.critical} tone="text-crit" />
        <Stat label="Passages analysés" value={record.stats.units} />
      </div>

      <LegalNotice />

      <div className="grid gap-4 lg:grid-cols-2">
        {record.fields.map((f) => (
          <section key={f.key} className="card card-hover p-5" aria-labelledby={`f-${f.key}`}>
            <h3 id={`f-${f.key}`} className="text-sm font-medium text-mute">{f.label}</h3>
            {f.value ? (
              <p className="mt-1.5 font-display text-lg font-semibold text-text">{f.value}</p>
            ) : (
              <p className="mt-1.5 inline-flex items-center gap-2 font-display text-lg font-semibold text-mute">
                <CircleHelp size={18} aria-hidden="true" /> Information non identifiée
              </p>
            )}
            {f.excerpts.length > 0 && (
              <ul className="mt-4 space-y-2.5">
                {f.excerpts.map((e, i) => (
                  <li key={i} className="rounded-lg bg-ink-700/60 p-3">
                    <p className="flex gap-2 text-sm leading-relaxed text-soft">
                      <Quote size={14} className="mt-1 shrink-0 text-cyan/70" aria-hidden="true" />
                      <span>{e.text}</span>
                    </p>
                    <div className="mt-1.5 pl-6">
                      <RefTag refv={e.ref} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {!f.value && <p className="mt-2 text-xs text-mute">Aucun passage correspondant n&apos;a été repéré. L&apos;information peut être absente ou formulée de façon inhabituelle.</p>}
          </section>
        ))}
      </div>

      <section aria-labelledby="attention" className="space-y-3">
        <h3 id="attention" className="font-display text-xl font-semibold">Clauses importantes & points d&apos;attention</h3>
        {record.attention.length === 0 ? (
          <p className="card p-5 text-sm text-mute">
            Aucune des clauses sensibles connues de l&apos;outil n&apos;a été repérée (renouvellement tacite, pénalités, exclusion de remboursement, modification unilatérale, arbitrage…). Cela ne garantit pas leur absence.
          </p>
        ) : (
          record.attention.map((a, i) => (
            <article key={i} className="card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge severity={a.severity} />
                <h4 className="font-semibold">{a.label}</h4>
              </div>
              <p className="mt-2 text-sm text-soft">{a.explanation}</p>
              <blockquote className="mt-3 rounded-lg bg-ink-700/60 p-3 text-sm leading-relaxed text-text">{a.excerpt.text}</blockquote>
              <div className="mt-1.5">
                <RefTag refv={a.excerpt.ref} />
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
