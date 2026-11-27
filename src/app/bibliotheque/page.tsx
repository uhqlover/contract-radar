import type { Metadata } from "next";
import { LibraryView } from "@/components/LibraryView";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Bibliothèque", description: "Historique local de vos analyses de contrats, stocké uniquement sur votre appareil." };

export default function BibliothequePage() {
  return (
    <>
      <PageHeader eyebrow="Historique local" title="Bibliothèque">
        Toutes vos analyses, enregistrées uniquement dans ce navigateur (IndexedDB). Rien n&apos;est envoyé sur un serveur. Effacer les
        données du site dans votre navigateur supprime aussi cet historique.
      </PageHeader>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <LibraryView />
      </div>
    </>
  );
}
