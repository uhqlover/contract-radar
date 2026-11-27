import type { Metadata } from "next";
import { CompareTool } from "@/components/CompareTool";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Comparer deux versions",
  description: "Comparez deux versions d'un contrat, de CGU ou de CGV et repérez les changements importants. Traitement local, sans compte.",
};

export default function ComparerPage() {
  return (
    <>
      <PageHeader eyebrow="Comparaison" title="Comparer deux versions d'un contrat">
        Importez l&apos;ancienne et la nouvelle version. CONTRACT RADAR aligne les paragraphes, repère les reformulations, puis classe chaque
        changement selon son importance estimée, avec les formulations exactes à l&apos;appui. Tout se passe dans votre navigateur.
      </PageHeader>
      <CompareTool />
    </>
  );
}
