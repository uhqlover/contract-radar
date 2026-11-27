import { BookMarked, FileSearch, FileStack, GitCompareArrows, MessageSquareText, Radar } from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { AppLink as Link } from "@/components/AppLink";

const FEATURES = [
  { Icon: GitCompareArrows, title: "Comparer deux versions", href: "/comparer", text: "Chaque différence est classée et expliquée, avec les deux formulations côte à côte." },
  { Icon: FileSearch, title: "Fiche de synthèse", href: "/analyser", text: "Prix, durée, résiliation, remboursement, garanties. Avec l'extrait exact pour chaque information." },
  { Icon: MessageSquareText, title: "Assistant", href: "/assistant", text: "Posez une question. La réponse cite uniquement des passages du document." },
  { Icon: Radar, title: "Surveillance manuelle", href: "/surveillance", text: "Gardez une version de référence de vos CGU et comparez-la à la suivante." },
  { Icon: BookMarked, title: "Bibliothèque", href: "/bibliotheque", text: "Vos analyses restent sur votre appareil. Supprimez-les quand vous voulez." },
  { Icon: FileStack, title: "PDF, Word, texte, photo", href: "/comparer", text: "Extraction locale des PDF et DOCX, et lecture des scans par OCR." },
];

const STEPS = [
  ["Importez", "Deux versions d'un même document. Le texte est extrait dans votre navigateur."],
  ["Comparez", "Les paragraphes sont alignés, les reformulations repérées, les chiffres et clauses analysés."],
  ["Vérifiez", "Chaque changement est classé Critique, À surveiller ou Informatif, avec sa page ou sa section."],
];

export default function Home() {
  return (
    <>
      {/* Accroche */}
      <section className="mx-auto max-w-5xl px-4 pt-20 text-center sm:px-6 sm:pt-32">
        <div className="animate-rise">
          <h1 className="mx-auto max-w-4xl font-display text-[2.6rem] font-semibold leading-[1.05] sm:text-7xl">
            Les changements importants ne devraient jamais passer inaperçus.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-xl leading-relaxed text-soft">
            Comparez deux versions d&apos;un contrat, de CGU ou de CGV. Voyez ce qui change vraiment : prix, engagement, résiliation,
            responsabilité.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link href="/comparer" className="btn btn-primary !px-6 !py-3 text-base">
              Comparer deux versions
            </Link>
            <Link href="/analyser" className="px-2 py-3 text-base text-cyan hover:underline">
              Analyser un seul document
            </Link>
          </div>
          <p className="mt-6 text-sm text-mute">Gratuit. Sans compte. Rien ne quitte votre navigateur.</p>
        </div>

        {/* Aperçu d'un résultat (exemple illustratif, pas une vraie analyse) */}
        <figure className="mx-auto mt-20 max-w-3xl text-left">
          <div className="card overflow-hidden p-6 sm:p-8">
            <div className="flex items-baseline justify-between gap-4">
              <p className="font-semibold">Changement de prix</p>
              <p className="text-sm font-medium text-crit">Critique</p>
            </div>
            <div className="mt-5 grid gap-6 text-[0.95rem] leading-relaxed sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs text-mute">Avant</p>
                <p className="text-soft">
                  L&apos;abonnement est facturé <span className="diff-del">9,99 €</span> TTC par mois, sans engagement.
                </p>
              </div>
              <div>
                <p className="mb-1.5 text-xs text-mute">Après</p>
                <p>
                  L&apos;abonnement est facturé <span className="diff-ins">12,99 €</span> TTC par mois,{" "}
                  <span className="diff-ins">engagement 12 mois</span>.
                </p>
              </div>
            </div>
            <p className="mt-6 border-t border-line pt-5 text-sm leading-relaxed text-mute">
              Le prix augmente de 30 % et une durée d&apos;engagement apparaît. Page 2, article 4.
            </p>
          </div>
          <figcaption className="mt-3 text-center text-xs text-mute">Exemple illustratif</figcaption>
        </figure>
      </section>

      {/* Fonctionnement : une vraie séquence, donc numérotée */}
      <section className="mx-auto max-w-5xl px-4 pt-32 sm:px-6" aria-labelledby="how">
        <h2 id="how" className="font-display text-4xl font-semibold sm:text-5xl">Trois étapes.</h2>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <li key={t}>
              <p className="text-sm text-mute">{i + 1}</p>
              <h3 className="mt-2 text-xl font-semibold">{t}</h3>
              <p className="mt-2 leading-relaxed text-soft">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Outils */}
      <section className="mx-auto max-w-5xl px-4 pt-32 sm:px-6" aria-labelledby="features">
        <h2 id="features" className="font-display text-4xl font-semibold sm:text-5xl">Tout ce qu&apos;il faut. Rien de plus.</h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ Icon, title, text, href }) => (
            <Link key={title} href={href} className="card card-hover block p-7">
              <Icon size={22} className="text-soft" aria-hidden="true" />
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-soft">{text}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Confidentialité */}
      <section className="mx-auto max-w-3xl px-4 pt-32 text-center sm:px-6" aria-labelledby="privacy">
        <h2 id="privacy" className="font-display text-4xl font-semibold sm:text-5xl">Vos contrats restent chez vous.</h2>
        <p className="mx-auto mt-6 max-w-2xl text-xl leading-relaxed text-soft">
          L&apos;extraction, la comparaison et l&apos;assistant fonctionnent dans votre navigateur. Aucun serveur ne reçoit vos documents.
          Pas de compte, pas de statistiques, effacement en un clic.
        </p>
        <Link href="/confidentialite" className="mt-6 inline-block text-cyan hover:underline">
          Lire la politique de confidentialité
        </Link>
      </section>

      <AdSlot className="pt-24" />

      {/* Dons */}
      <section className="mx-auto max-w-3xl px-4 pt-32 text-center sm:px-6" aria-labelledby="donate">
        <h2 id="donate" className="font-display text-3xl font-semibold sm:text-4xl">Gratuit. Indépendant.</h2>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-soft">
          Toutes les fonctionnalités sont gratuites. Si l&apos;outil vous aide, un don volontaire contribue à son maintien.
        </p>
        <Link href="/soutenir" className="btn btn-ghost mt-8">
          Soutenir le projet
        </Link>
      </section>
    </>
  );
}
