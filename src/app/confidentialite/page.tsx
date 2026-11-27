import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DataControls } from "@/components/DataControls";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Confidentialité", description: "Comment CONTRACT RADAR traite vos documents : localement, sans compte, sans envoi à un serveur." };

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <div className="space-y-3 text-[0.95rem] leading-relaxed text-soft [&_strong]:text-text [&_li]:ml-5 [&_li]:list-disc">{children}</div>
    </section>
  );
}

export default function ConfidentialitePage() {
  return (
    <>
      <PageHeader eyebrow="Politique de confidentialité" title="Vos documents, vos données">
        Version du 26 novembre 2026. Cette page décrit précisément ce qui se passe quand vous utilisez CONTRACT RADAR.
      </PageHeader>
      <div className="mx-auto grid max-w-5xl gap-10 px-4 py-10 sm:px-6 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-10 break-words">
          <Block title="1. Traitement local des documents">
            <p>
              Les fichiers que vous importez (PDF, DOCX, TXT, images) sont lus <strong>par votre navigateur, sur votre appareil</strong>. L&apos;extraction
              du texte, la comparaison, la fiche de synthèse et l&apos;assistant sont exécutés en JavaScript dans la page.{" "}
              <strong>Aucun document ni texte extrait n&apos;est envoyé à un serveur</strong> de CONTRACT RADAR ou d&apos;un tiers.
            </p>
            <p>Aucun modèle d&apos;intelligence artificielle n&apos;est entraîné sur vos documents. L&apos;assistant est un moteur de recherche local, pas un service d&apos;IA externe.</p>
          </Block>
          <Block title="2. Stockage sur votre appareil">
            <p>
              Les analyses (textes extraits, résultats) et les documents suivis sont enregistrés dans la base <strong>IndexedDB</strong> de votre
              navigateur, pour ce site uniquement. Ils ne sont ni synchronisés, ni sauvegardés ailleurs : ils ne sont pas accessibles depuis un autre
              appareil, et sont perdus si vous effacez les données du site.
            </p>
            <p>Vous pouvez supprimer une analyse depuis la Bibliothèque, ou toutes vos données avec le bouton ci-contre.</p>
            <p>Quelques préférences (par exemple votre choix concernant la publicité) sont stockées dans le <code>localStorage</code> du navigateur.</p>
          </Block>
          <Block title="3. Aucun compte, aucune collecte inutile">
            <ul>
              <li>Pas d&apos;inscription, pas de connexion, pas de mot de passe.</li>
              <li>Pas d&apos;outil de mesure d&apos;audience ni de pistage intégré au site.</li>
              <li>Pas de formulaire collectant des données personnelles.</li>
            </ul>
          </Block>
          <Block title="4. Services externes utilisés">
            <ul>
              <li>
                <strong>Hébergement (Vercel)</strong> : comme tout hébergeur, Vercel traite les données techniques nécessaires pour servir les pages
                (adresse IP, navigateur, journaux techniques). Vos documents n&apos;en font pas partie.
              </li>
              <li>
                <strong>Polices de caractères</strong> : intégrées au site lors de la compilation, elles ne sont pas chargées depuis Google à
                chaque visite.
              </li>
              <li>
                <strong>OCR (images et PDF scannés uniquement)</strong> : à la première utilisation, le moteur Tesseract et les données de langue
                (environ 15 Mo) sont téléchargés depuis le CDN jsDelivr. <strong>Votre image n&apos;est pas envoyée</strong> : seul le moteur est
                téléchargé, la reconnaissance se fait sur votre appareil. jsDelivr voit votre adresse IP lors de ce téléchargement.
              </li>
              <li>
                <strong>Dons</strong> : le bouton PayPal ouvre le site de PayPal, soumis à sa propre politique. Les adresses de cryptomonnaies sont
                affichées en clair ; les QR codes sont générés localement.
              </li>
              <li>
                <strong>Publicité (si activée)</strong> : des emplacements Google AdSense peuvent apparaître sur les pages d&apos;information (accueil,
                soutien). Le script n&apos;est chargé <strong>qu&apos;après votre accord explicite</strong> et peut alors déposer des cookies. Il
                n&apos;est jamais chargé sur les pages qui traitent vos documents ; si vous passez d&apos;une page avec publicité à un outil, la page est
                entièrement rechargée pour que le script ne s&apos;exécute pas à côté de vos documents.
              </li>
            </ul>
          </Block>
          <Block title="5. Sécurité">
            <ul>
              <li>Les fichiers sont vérifiés d&apos;après leur contenu réel (signature binaire), pas seulement leur extension. Taille maximale : 25 Mo.</li>
              <li>Le texte extrait est affiché comme du texte brut : aucun code contenu dans un document n&apos;est exécuté.</li>
              <li>Les PDF sont lus avec pdf.js sans formulaires XFA, et sans évaluation de code.</li>
              <li>Aucune clé d&apos;API secrète n&apos;est présente dans le code du site.</li>
            </ul>
          </Block>
          <Block title="6. Limites de l'analyse">
            <p>
              Les résultats sont produits par des règles automatiques. Ils peuvent manquer un changement ou en surestimer l&apos;importance. Ils ne
              constituent pas un conseil juridique. Pour toute décision importante, consultez un professionnel du droit ou une association de
              consommateurs.
            </p>
          </Block>
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <DataControls />
        </aside>
      </div>
    </>
  );
}
