import type { Metadata } from "next";
import { AssistantView } from "@/components/AssistantView";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Assistant", description: "Posez des questions sur un contrat : réponses basées uniquement sur le document, passages cités." };

export default function AssistantPage() {
  return (
    <>
      <PageHeader eyebrow="Assistant de compréhension" title="Interroger un contrat">
        Posez vos questions en langage courant. Les réponses s&apos;appuient uniquement sur le contenu du document et citent les passages
        utilisés. Si la réponse n&apos;y figure pas, l&apos;assistant le dit.
      </PageHeader>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <AssistantView />
      </div>
    </>
  );
}
