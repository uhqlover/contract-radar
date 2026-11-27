import type { Metadata } from "next";
import { AnalyzeTool } from "@/components/AnalyzeTool";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Analyser un contrat",
  description: "Fiche de synthèse d'un contrat : prix, durée, renouvellement, résiliation, remboursement, obligations, pénalités, garanties — avec extraits.",
};

export default function AnalyserPage() {
  return (
    <>
      <PageHeader eyebrow="Analyse individuelle" title="Analyser un contrat">
        Importez un document pour obtenir une fiche de synthèse : prix, durée, renouvellement, résiliation, remboursement, obligations,
        pénalités, garanties et clauses sensibles. Chaque information est accompagnée de l&apos;extrait qui permet de la vérifier. Quand
        une information n&apos;est pas trouvée, l&apos;outil l&apos;indique au lieu de l&apos;inventer.
      </PageHeader>
      <AnalyzeTool />
    </>
  );
}
