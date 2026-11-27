"use client";

import { AlertTriangle, CheckCircle2, ClipboardPaste, FileText, Upload, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { ACCEPT, extractFile, ExtractError, fromPastedText } from "@/lib/extract";
import type { ExtractedDoc } from "@/lib/types";
import { formatBytes, Spinner } from "./ui";

const KIND_LABEL: Record<string, string> = { pdf: "PDF", docx: "Word", txt: "Texte", image: "Image (OCR)", paste: "Texte collé" };

export function DocumentInput({
  label,
  doc,
  onChange,
  tone = "cyan",
}: {
  label: string;
  doc: ExtractedDoc | null;
  onChange: (d: ExtractedDoc | null) => void;
  tone?: "cyan" | "volt";
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"file" | "paste">("file");
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [paste, setPaste] = useState("");

  async function handleFile(file: File) {
    setError(null);
    setBusy("Validation du fichier…");
    setProgress(undefined);
    try {
      const d = await extractFile(file, (m, r) => {
        setBusy(m);
        setProgress(r);
      });
      onChange(d);
    } catch (e) {
      setError(e instanceof ExtractError ? e.message : "Erreur inattendue pendant la lecture du fichier. Essayez un autre format (PDF, DOCX ou TXT).");
      if (!(e instanceof ExtractError)) console.error(e);
    } finally {
      setBusy(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handlePaste() {
    setError(null);
    try {
      onChange(fromPastedText(paste, `Texte collé — ${label.replace(/\s*\(.*\)$/, "")} — ${new Date().toLocaleDateString("fr-FR")}`));
      setPaste("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  const accent = tone === "cyan" ? "text-cyan" : "text-soft";
  const chars = doc ? doc.pages.reduce((s, p) => s + p.length, 0) : 0;

  return (
    <section className="card flex flex-col p-5" aria-labelledby={`${id}-t`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={`${id}-t`} className="font-display text-lg font-semibold">
          {label}
        </h2>
        {!doc && (
          <div className="flex rounded-full bg-ink-700 p-0.5 text-xs" role="tablist" aria-label="Mode d'import">
            {(["file", "paste"] as const).map((m) => (
              <button type="button"
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 ${mode === m ? "bg-ink-600 text-text" : "text-mute hover:text-text"}`}
              >
                {m === "file" ? "Fichier" : "Coller du texte"}
              </button>
            ))}
          </div>
        )}
      </div>

      {doc ? (
        <div className="animate-rise flex flex-1 flex-col gap-3">
          <div className="flex items-start gap-3 rounded-xl bg-ink-700/60 p-4">
            <FileText className={`mt-0.5 shrink-0 ${accent}`} size={22} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium" title={doc.name}>{doc.name}</p>
              <p className="mt-1 text-xs text-mute">
                {KIND_LABEL[doc.kind]} · {formatBytes(doc.size)} · {doc.pages.length > 1 ? `${doc.pages.length} pages · ` : ""}
                {chars.toLocaleString("fr-FR")} caractères
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-info">
                <CheckCircle2 size={14} aria-hidden="true" /> Texte extrait localement
              </p>
            </div>
            <button type="button" className="btn btn-ghost !p-2" onClick={() => onChange(null)} aria-label={`Retirer ${doc.name}`}>
              <X size={16} />
            </button>
          </div>
          {doc.warnings.map((w) => (
            <p key={w} className="flex gap-2 rounded-lg border border-warn/30 bg-warn/[0.07] p-3 text-xs leading-relaxed text-warn">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" /> {w}
            </p>
          ))}
          <details className="group rounded-xl bg-ink-700/60 text-sm">
            <summary className="cursor-pointer select-none px-4 py-2.5 text-mute hover:text-text">Voir le texte extrait</summary>
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words border-t border-line px-4 py-3 font-mono text-xs leading-relaxed text-soft">
              {doc.pages.map((p, i) => (doc.pages.length > 1 ? `— Page ${i + 1} —\n${p}\n\n` : p)).join("").slice(0, 20000)}
              {chars > 20000 ? "\n…" : ""}
            </pre>
          </details>
        </div>
      ) : mode === "file" ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files?.[0];
            if (f && !busy) void handleFile(f);
          }}
          className={`flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-4 py-10 text-center transition-colors ${
            drag ? "border-cyan bg-cyan/[0.04]" : "border-line-strong"
          }`}
        >
          {busy ? (
            <div className="flex w-full max-w-xs flex-col items-center gap-3">
              <Spinner label={busy} />
              {progress !== undefined && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-700" aria-hidden="true">
                  <div className="h-full bg-cyan transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
                </div>
              )}
            </div>
          ) : (
            <>
              <Upload className={accent} size={28} aria-hidden="true" />
              <p className="text-sm text-soft">Glissez un fichier ici ou</p>
              <button type="button" className="btn btn-ghost" onClick={() => inputRef.current?.click()}>
                Choisir un fichier
              </button>
              <p className="text-xs text-mute">PDF, DOCX, TXT ou image (OCR). 25 Mo max.</p>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            aria-label={`Importer ${label}`}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-3">
          <label htmlFor={`${id}-paste`} className="sr-only">Texte du document</label>
          <textarea
            id={`${id}-paste`}
            className="input min-h-48 flex-1 resize-y font-mono text-base sm:text-xs leading-relaxed"
            placeholder="Collez ici le texte des conditions (CGU, CGV, contrat…)"
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
          />
          <button type="button" className="btn btn-ghost self-end" onClick={handlePaste} disabled={paste.trim().length < 20}>
            <ClipboardPaste size={16} /> Utiliser ce texte
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 flex gap-2 rounded-lg border border-crit/35 bg-crit/[0.08] p-3 text-sm text-[#ff9fb0]">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> {error}
        </p>
      )}
    </section>
  );
}
