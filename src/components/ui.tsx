import { AlertOctagon, Eye, Info, Loader2, Scale } from "lucide-react";
import type { ReactNode } from "react";
import { formatRef } from "@/lib/text";
import type { Ref, Severity } from "@/lib/types";

// `eyebrow` reste dans la signature pour la compatibilité des pages, mais n'est plus affiché :
// un grand titre et une phrase suffisent.
export function PageHeader({ title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-10 pt-16 sm:px-6 sm:pb-14 sm:pt-24">
      <h1 className="font-display text-4xl font-semibold sm:text-5xl">{title}</h1>
      {children && <div className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">{children}</div>}
    </div>
  );
}

export const SEVERITY: Record<Severity, { label: string; text: string; bg: string; border: string; dot: string; Icon: typeof Info }> = {
  critical: { label: "Critique", text: "text-crit", bg: "bg-crit/10", border: "border-crit/35", dot: "bg-crit", Icon: AlertOctagon },
  watch: { label: "À surveiller", text: "text-warn", bg: "bg-warn/10", border: "border-warn/35", dot: "bg-warn", Icon: Eye },
  info: { label: "Informatif", text: "text-info", bg: "bg-info/10", border: "border-info/30", dot: "bg-info", Icon: Info },
};

export function SeverityBadge({ severity, className = "" }: { severity: Severity; className?: string }) {
  const s = SEVERITY[severity];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${s.text} ${s.bg} ${className}`}>
      <s.Icon size={12} aria-hidden="true" />
      {s.label}
    </span>
  );
}

export function RefTag({ refv, prefix }: { refv?: Ref; prefix?: string }) {
  return (
    <span className="text-xs text-mute">
      {prefix ? `${prefix} · ` : ""}
      {formatRef(refv)}
    </span>
  );
}

export function LegalNotice({ className = "" }: { className?: string }) {
  return (
    <div className={`flex gap-3 rounded-2xl bg-ink-800 p-4 text-sm leading-relaxed text-soft ${className}`} role="note">
      <Scale size={18} className="mt-0.5 shrink-0 text-mute" aria-hidden="true" />
      <p>
        <strong className="text-text">Analyse automatique, non juridique.</strong> Les niveaux d&apos;importance et explications sont des
        estimations produites par des règles de détection. Elles peuvent être incomplètes ou erronées. Vérifiez toujours les extraits
        dans le document original et consultez un professionnel du droit pour toute décision importante.
      </p>
    </div>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-soft" role="status">
      <Loader2 size={16} className="animate-spin text-cyan" aria-hidden="true" />
      {label}
    </span>
  );
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="text-mute">{icon}</div>
      <p className="font-display text-lg font-semibold">{title}</p>
      {children && <div className="max-w-md text-sm leading-relaxed text-mute">{children}</div>}
    </div>
  );
}

export function Stat({ label, value, tone = "text-text" }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div className="card px-5 py-4">
      <p className={`font-display text-3xl font-semibold ${tone}`}>{value}</p>
      <p className="mt-1 text-sm text-mute">{label}</p>
    </div>
  );
}

export function formatDate(ts: number) {
  return new Date(ts).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} o`;
  if (n < 1048576) return `${(n / 1024).toFixed(0)} Ko`;
  return `${(n / 1048576).toFixed(1)} Mo`;
}
