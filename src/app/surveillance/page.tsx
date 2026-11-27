import { Info } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { WatchView } from "@/components/WatchView";

export const metadata: Metadata = { title: "Surveillance", description: "Suivez vos CGU et CGV : gardez une version de référence et comparez-la aux nouvelles versions." };

export default function SurveillancePage() {
  return (
    <>
      <PageHeader eyebrow="Surveillance manuelle" title="Surveillance des contrats">
        Enregistrez l&apos;adresse d&apos;une page de CGU, de CGV ou de contrat, conservez la version que vous avez acceptée, puis comparez-la
        à chaque nouvelle version en un clic.
      </PageHeader>
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
        <section className="flex gap-3 rounded-2xl bg-ink-800 p-5 text-sm leading-relaxed text-soft" aria-labelledby="limits">
          <Info size={18} className="mt-0.5 shrink-0 text-mute" aria-hidden="true" />
          <div>
            <h2 id="limits" className="font-semibold text-text">Ce que fait (et ne fait pas) cette fonction</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                <strong className="text-text">Aucune surveillance automatique en arrière-plan.</strong> Le site n&apos;a pas de serveur qui visite les
                pages à votre place, et votre navigateur ne peut pas le faire quand l&apos;onglet est fermé.
              </li>
              <li>
                Le site <strong className="text-text">ne télécharge pas</strong> les pages enregistrées : la plupart des sites bloquent la lecture
                automatisée de leur contenu depuis un autre site (règles CORS, protections anti-robots, pages derrière connexion). Aucune de ces
                protections n&apos;est contournée.
              </li>
              <li>
                Le rappel de revérification est une simple date affichée ici lors de votre visite. Une page n&apos;est jamais présentée comme
                « vérifiée » sans qu&apos;une comparaison ait réellement été faite par vous.
              </li>
              <li>
                Pour comparer : ouvrez la page, copiez son texte ou enregistrez-la en PDF, puis importez-la. La comparaison classique reste disponible
                dans « Comparer ».
              </li>
            </ul>
          </div>
        </section>
        <WatchView />
      </div>
    </>
  );
}
