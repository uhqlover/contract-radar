"use client";

import { Bot, CircleSlash, Quote, Send, User } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { answerQuestion, type AssistantAnswer, type AssistantContext, SUGGESTIONS } from "@/lib/assistant";
import { listAnalyses, saveAnalysis } from "@/lib/db";
import { buildSingleRecord } from "@/lib/records";
import { segment, truncate } from "@/lib/text";
import type { AnalysisRecord, ExtractedDoc } from "@/lib/types";
import { DocumentInput } from "./DocumentInput";
import { formatDate, RefTag, SeverityBadge, Spinner } from "./ui";

type Msg = { role: "user"; text: string } | { role: "bot"; answer: AssistantAnswer };

export function AssistantView() {
  const [records, setRecords] = useState<AnalysisRecord[] | null>(null);
  const [selected, setSelected] = useState<string>("");
  const [upload, setUpload] = useState<ExtractedDoc | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("id");
    listAnalyses()
      .then((r) => {
        setRecords(r);
        if (wanted && r.some((x) => x.id === wanted)) setSelected(wanted);
        else if (r[0]) setSelected(r[0].id);
        else setSelected("__upload");
      })
      .catch(() => {
        setRecords([]);
        setSelected("__upload");
      });
  }, []);

  const record = records?.find((r) => r.id === selected);
  const ctx: AssistantContext | null = useMemo(() => {
    if (!record) return null;
    if (record.type === "compare") return { units: segment(record.docB.pages), oldUnits: segment(record.docA.pages), changes: record.changes };
    return { units: segment(record.doc.pages) };
  }, [record]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  async function handleUpload(d: ExtractedDoc | null) {
    setUpload(d);
    if (!d) return;
    const rec = buildSingleRecord(d);
    try {
      await saveAnalysis(rec);
    } catch {}
    setRecords((r) => [rec, ...(r ?? [])]);
    setSelected(rec.id);
    setUpload(null);
    setMessages([]);
  }

  function ask(q: string) {
    if (!ctx || !q.trim()) return;
    const answer = answerQuestion(q, ctx);
    setMessages((m) => [...m, { role: "user", text: q.trim() }, { role: "bot", answer }]);
    setInput("");
  }

  if (records === null) return <div className="py-16 text-center"><Spinner label="Chargement…" /></div>;

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <aside className="space-y-4">
        <div className="card p-4">
          <label htmlFor="ctx" className="mb-2 block text-sm font-medium">Document interrogé</label>
          <select
            id="ctx"
            className="input text-base sm:text-sm"
            value={selected}
            onChange={(e) => {
              setSelected(e.target.value);
              setMessages([]);
            }}
          >
            {records.map((r) => (
              <option key={r.id} value={r.id}>
                {r.type === "compare" ? "⇄ " : "▤ "}
                {truncate(r.name, 60)} — {new Date(r.createdAt).toLocaleDateString("fr-FR")}
              </option>
            ))}
            <option value="__upload">+ Importer un nouveau document</option>
          </select>
          {record && (
            <p className="mt-2 text-xs text-mute">
              {record.type === "compare" ? `Comparaison de ${formatDate(record.createdAt)} : les questions portent sur la nouvelle version et sur les changements détectés.` : `Fiche du ${formatDate(record.createdAt)}.`}
            </p>
          )}
        </div>
        {selected === "__upload" && <DocumentInput label="Document" doc={upload} onChange={handleUpload} />}
        <div className="rounded-xl bg-ink-700/60 p-4 text-xs leading-relaxed text-mute">
          <p className="mb-1 font-semibold text-soft">Comment répond l&apos;assistant ?</p>
          C&apos;est un moteur de recherche local, pas une IA générative : il repère les passages du document qui correspondent à votre
          question et les cite tels quels. Il n&apos;invente rien, ne contacte aucun service externe et indique clairement quand il ne trouve pas
          de réponse.
        </div>
      </aside>

      <section className="card flex min-h-[560px] flex-col" aria-label="Conversation">
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6" aria-live="polite">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-10 text-center">
              <div className="text-mute"><Bot size={30} /></div>
              <p className="font-display text-lg font-semibold">Posez une question sur {ctx ? "ce document" : "un document"}</p>
              {!ctx && <p className="max-w-sm text-sm text-mute">Choisissez une analyse de votre bibliothèque ou importez un document.</p>}
            </div>
          )}
          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="flex justify-end gap-3">
                <p className="max-w-[85%] rounded-2xl rounded-tr-sm bg-ink-600 px-4 py-2.5 text-sm">{m.text}</p>
                <User size={18} className="mt-2 shrink-0 text-mute" aria-hidden="true" />
              </div>
            ) : (
              <BotMessage key={i} a={m.answer} />
            ),
          )}
          <div ref={endRef} />
        </div>
        <div className="border-t border-line p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button key={s} disabled={!ctx} onClick={() => ask(s)} className="rounded-full bg-ink-700 px-3 py-1 text-xs text-soft hover:border-cyan/40 hover:text-cyan-soft disabled:opacity-40">
                {s}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <label htmlFor="q" className="sr-only">Votre question</label>
            <input id="q" className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder={ctx ? "Ex. : quel est le délai de préavis ?" : "Choisissez d'abord un document"} disabled={!ctx} maxLength={300} />
            <button className="btn btn-primary" disabled={!ctx || !input.trim()} aria-label="Envoyer">
              <Send size={16} />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

function BotMessage({ a }: { a: AssistantAnswer }) {
  return (
    <div className="flex gap-3">
      <Bot size={18} className="mt-2 shrink-0 text-cyan" aria-hidden="true" />
      <div className="min-w-0 max-w-[92%] space-y-3">
        <p className={`rounded-2xl rounded-tl-sm border px-4 py-2.5 text-sm leading-relaxed ${a.found ? "border-line bg-ink-800/70" : "border-warn/30 bg-warn/[0.06] text-warn"}`}>
          {!a.found && <CircleSlash size={14} className="mr-1.5 inline" aria-hidden="true" />}
          {a.text}
        </p>
        {a.changes?.map((c) => (
          <div key={c.id} className="rounded-xl bg-ink-700/60 p-3 text-sm">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <SeverityBadge severity={c.severity} />
              <span className="font-semibold">{c.title}</span>
            </div>
            {c.oldText && <p className="text-soft"><span className="text-xs text-mute">Avant · </span>« {truncate(c.oldText, 320)} »</p>}
            {c.newText && <p className="mt-1 text-text"><span className="text-xs text-mute">Après · </span>« {truncate(c.newText, 320)} »</p>}
            <div className="mt-1.5"><RefTag refv={c.newRef ?? c.oldRef} /></div>
          </div>
        ))}
        {a.citations.map((c, i) => (
          <blockquote key={i} className="rounded-xl bg-ink-700/60 p-3 text-sm">
            {c.label && <p className="mb-1 text-xs text-warn">{c.label}</p>}
            <p className="flex gap-2 leading-relaxed text-soft">
              <Quote size={13} className="mt-1 shrink-0 text-cyan/70" aria-hidden="true" />
              <span>{c.text}</span>
            </p>
            <div className="mt-1.5 pl-5"><RefTag refv={c.ref} /></div>
          </blockquote>
        ))}
        {a.found && <p className="text-[0.7rem] text-mute">Réponse construite à partir d&apos;extraits : vérifiez dans le document original. Ceci n&apos;est pas un avis juridique.</p>}
      </div>
    </div>
  );
}
