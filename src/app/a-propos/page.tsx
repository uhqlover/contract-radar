import { ArrowRight, Cpu, Layers, ScanText, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { AdSlot } from "@/components/AdSlot";
import { AppLink as Link } from "@/components/AppLink";
import { LegalNotice, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "À propos", description: "Pourquoi et comment fonctionne CONTRACT RADAR, ses méthodes d'analyse et ses limites." };

export default function AProposPage() {
  return (
    <>
      <PageHeader eyebrow="À propos" title="Rendre les contrats lisibles">
        CONTRACT RADAR est un projet personnel, gratuit et à but non lucratif. Il part d&apos;un constat simple : les conditions d&apos;un service
        changent souvent, et les modifications importantes se cachent au milieu de dizaines de pages.
      </PageHeader>
      <div className="mx-auto max-w-5xl space-y-14 px-4 py-12 sm:px-6">
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            [ScanText, "Extraction", "pdf.js pour les PDF, mammoth pour les DOCX, Tesseract pour l'OCR des images et scans. Le texte est découpé en paragraphes, avec page et section."],
            [Layers, "Alignement", "Algorithme de différence de Myers sur les paragraphes, puis rapprochement des passages reformulés par similarité lexicale et appartenance au même article."],
            [Cpu, "Classification", "Règles dédiées au français et à l'anglais : montants, pourcentages, durées, dates, renouvellement, résiliation, remboursement, responsabilité, pénalités, garanties, négations…"],
            [Sparkles, "Explication", "Chaque changement reçoit un niveau (Critique, À surveiller, Informatif), une explication simple et un indice de confiance."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Cpu;
            return (
              <div key={t as string} className="card p-5">
                <I className="text-cyan" size={22} />
                <h2 className="mt-3 font-display text-lg font-semibold">{t as string}</h2>
                <p className="mt-2 text-sm leading-relaxed text-soft">{d as string}</p>
              </div>
            );
          })}
        </section>

        <section className="grid gap-10 lg:grid-cols-2">
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold">Pourquoi pas d&apos;IA générative ?</h2>
            <p className="leading-relaxed text-soft">
              Une IA générative (type grand modèle de langage) peut reformuler et résumer, mais elle peut aussi inventer. Pour un outil dont la
              promesse est d&apos;être <strong className="text-text">vérifiable</strong>, nous avons fait le choix inverse : chaque résultat renvoie à un
              extrait exact du document, et l&apos;outil dit « Information non identifiée » plutôt que de deviner.
            </p>
            <p className="leading-relaxed text-soft">
              Ce choix permet aussi de garder vos documents sur votre appareil et de ne dépendre d&apos;aucun abonnement payant.
            </p>
          </div>
          <div className="card space-y-3 p-6 text-sm leading-relaxed text-soft">
            <h3 className="font-display text-lg font-semibold text-text">Et si une IA externe était ajoutée un jour ?</h3>
            <p>
              L&apos;architecture le permet comme module <strong className="text-text">optionnel et désactivé par défaut</strong> : une fonction serveur
              (Vercel Function) relaierait la question et les seuls extraits pertinents vers une API d&apos;IA, avec une clé stockée côté serveur, jamais
              dans le navigateur.
            </p>
            <p>
              Coûts : ces API sont facturées au volume de texte traité (de l&apos;ordre de quelques centimes par question sur un long contrat). Ce
              module enverrait des extraits de vos documents à un tiers : il nécessiterait votre accord explicite à chaque utilisation. Le site
              resterait entièrement utilisable sans lui.
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold">Limites connues</h2>
          <ul className="grid gap-3 text-sm text-soft md:grid-cols-2">
            {[
              "Les PDF à mise en page complexe (colonnes, tableaux) peuvent être extraits dans un ordre imparfait.",
              "L'OCR peut mal lire des chiffres : vérifiez toujours les montants sur l'original.",
              "Les règles couvrent le français et l'anglais courants ; une formulation inhabituelle peut échapper à la détection.",
              "Le niveau d'importance est une estimation : un changement « Informatif » peut avoir des conséquences selon votre situation.",
              "La surveillance est manuelle : aucune page n'est visitée automatiquement.",
              "Les données sont liées à ce navigateur : elles ne se synchronisent pas entre appareils.",
            ].map((l) => (
              <li key={l} className="rounded-xl bg-ink-700/60 p-4">{l}</li>
            ))}
          </ul>
          <LegalNotice />
        </section>

        <section className="flex flex-wrap gap-3">
          <Link href="/comparer" className="btn btn-primary">Comparer deux versions <ArrowRight size={16} /></Link>
          <Link href="/confidentialite" className="btn btn-ghost">Confidentialité</Link>
          <Link href="/soutenir" className="btn btn-ghost">Soutenir le projet</Link>
        </section>
      </div>
      <AdSlot className="py-4" />
    </>
  );
}
