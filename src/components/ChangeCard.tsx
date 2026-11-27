"use client";

import { diffWordsWithSpace } from "diff";
import { ArrowRightLeft, Minus, MoveRight, Plus } from "lucide-react";
import { useMemo } from "react";
import type { Change } from "@/lib/types";
import { RefTag, SEVERITY, SeverityBadge } from "./ui";

const KIND = {
  added: { label: "Ajout", Icon: Plus },
  removed: { label: "Suppression", Icon: Minus },
  modified: { label: "Modification", Icon: ArrowRightLeft },
  moved: { label: "Déplacement", Icon: MoveRight },
} as const;

/** Affiche ancienne / nouvelle formulation avec surlignage mot à mot. */
export function DiffText({ oldText, newText }: { oldText: string; newText: string }) {
  const parts = useMemo(() => diffWordsWithSpace(oldText, newText), [oldText, newText]);
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div>
        <p className="mb-1.5 text-xs text-mute">Ancienne formulation</p>
        <blockquote className="rounded-lg bg-ink-700/60 p-3 text-sm leading-relaxed text-soft">
          {parts.map((p, i) => (p.added ? null : <span key={i} className={p.removed ? "diff-del" : undefined}>{p.value}</span>))}
        </blockquote>
      </div>
      <div>
        <p className="mb-1.5 text-xs text-mute">Nouvelle formulation</p>
        <blockquote className="rounded-lg bg-ink-700/60 p-3 text-sm leading-relaxed text-text">
          {parts.map((p, i) => (p.removed ? null : <span key={i} className={p.added ? "diff-ins" : undefined}>{p.value}</span>))}
        </blockquote>
      </div>
    </div>
  );
}

export function ChangeCard({ change, index }: { change: Change; index?: number }) {
  const sev = SEVERITY[change.severity];
  const kind = KIND[change.kind];
  return (
    <article className={`card card-hover animate-rise overflow-hidden border-l-2 ${sev.border}`} style={index !== undefined ? { animationDelay: `${Math.min(index, 10) * 30}ms` } : undefined}>
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <SeverityBadge severity={change.severity} />
        <span className="inline-flex items-center gap-1 rounded-full bg-ink-700 px-2 py-0.5 text-xs text-soft">
          <kind.Icon size={12} aria-hidden="true" /> {kind.label}
        </span>
        <h3 className="font-display text-[0.98rem] font-semibold">{change.title}</h3>
        <span className="ml-auto text-xs text-mute" title="Confiance de la détection automatique">
          confiance {change.confidence}
        </span>
      </header>
      <div className="space-y-4 p-4">
        {change.kind === "modified" && change.oldText && change.newText ? (
          <DiffText oldText={change.oldText} newText={change.newText} />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs text-mute">Ancienne formulation</p>
              {change.oldText ? (
                <blockquote className={`rounded-lg bg-ink-700/60 p-3 text-sm leading-relaxed ${change.kind === "removed" ? "bg-crit/[0.08] text-[#ffc2cc]" : "text-soft"}`}>{change.oldText}</blockquote>
              ) : (
                <p className="rounded-lg border border-dashed border-line p-3 text-sm italic text-mute">Absent de l&apos;ancienne version</p>
              )}
            </div>
            <div>
              <p className="mb-1.5 text-xs text-mute">Nouvelle formulation</p>
              {change.newText ? (
                <blockquote className={`rounded-lg bg-ink-700/60 p-3 text-sm leading-relaxed ${change.kind === "added" ? "bg-emerald-400/[0.08] text-[#bff5dd]" : "text-text"}`}>{change.newText}</blockquote>
              ) : (
                <p className="rounded-lg border border-dashed border-line p-3 text-sm italic text-mute">Absent de la nouvelle version</p>
              )}
            </div>
          </div>
        )}
        <ul className="space-y-2">
          {change.findings.map((f) => (
            <li key={f.label} className="flex gap-2.5 text-sm leading-relaxed">
              <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${SEVERITY[f.severity].dot}`} aria-hidden="true" />
              <span>
                <strong className="font-semibold text-text">{f.label}.</strong> <span className="text-soft">{f.explanation}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line pt-3">
          {change.oldText && <RefTag prefix="Ancienne" refv={change.oldRef} />}
          {change.newText && <RefTag prefix="Nouvelle" refv={change.newRef} />}
        </div>
      </div>
    </article>
  );
}
