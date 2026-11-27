# CONTRACT RADAR

> Les changements importants ne devraient jamais passer inaperçus.

Outil web **gratuit, sans compte** qui compare deux versions d'un contrat (CGU, CGV, contrat de service, abonnement…) et met en
évidence les changements importants : prix, durée d'engagement, renouvellement automatique, résiliation, remboursement,
responsabilité, obligations, pénalités, garanties. Tous les traitements ont lieu **dans le navigateur** : aucun document n'est
envoyé à un serveur.

## Fonctionnalités

| Section | Ce qu'elle fait |
| --- | --- |
| **Comparer** (`/comparer`) | Import de 2 versions (PDF, DOCX, TXT, image, texte collé) → alignement des paragraphes (diff de Myers) → appariement des reformulations → classement **Critique / À surveiller / Informatif**, ancienne et nouvelle formulation surlignées mot à mot, page et section, explication, indice de confiance. Filtres, recherche, export texte. |
| **Analyser** (`/analyser`) | Fiche de synthèse d'un document : prix, durée, renouvellement, résiliation, remboursement, obligations client/fournisseur, pénalités, garanties, responsabilité, clauses sensibles. Chaque rubrique cite ses extraits ; sinon « Information non identifiée ». |
| **Bibliothèque** (`/bibliotheque`) | Historique local (IndexedDB) : nom, date, nombre de modifications, nombre de critiques, ouverture, suppression unitaire ou totale. |
| **Surveillance** (`/surveillance`) | Enregistre l'URL d'une page de CGU/CGV + une version de référence, rappel de revérification, comparaison d'une nouvelle version à la référence, historique. **Manuelle** : le site ne visite aucune page (voir limites). |
| **Assistant** (`/assistant`) | Questions en langage courant sur une analyse : moteur de recherche local (BM25 + intentions), réponses composées uniquement d'extraits cités ; dit clairement quand il ne trouve pas. |
| **Soutenir** (`/soutenir`) | Dons volontaires : PayPal + Litecoin, Bitcoin, Solana (adresse, réseau, copie avec confirmation, QR code généré localement). |
| **À propos**, **Confidentialité** | Méthode, limites, politique de confidentialité détaillée, bouton d'effacement de toutes les données locales. |

## Stack

- **Next.js 16** (App Router, toutes les pages pré-rendues en statique) · **TypeScript** · **Tailwind CSS 4**
- `pdfjs-dist` (PDF), `mammoth` (DOCX), `tesseract.js` (OCR, chargé à la demande), `diff` (algorithme de Myers), `idb` (IndexedDB), `qrcode`, `lucide-react`
- Aucun backend, aucune base de données, aucune API payante, aucun secret.

```
src/
  app/            pages (accueil, comparer, analyser, bibliotheque, resultat, surveillance, assistant, a-propos, soutenir, confidentialite)
  components/     UI réutilisable (DocumentInput, ChangeCard, CompareResults, AnalysisResults, AdSlot, …)
  lib/
    extract.ts    validation (signature binaire) + extraction PDF / DOCX / TXT / OCR
    text.ts       normalisation, segmentation en paragraphes/phrases avec page et section
    rules.ts      règles de détection (catégories, montants, durées, dates, clauses à risque)
    compare.ts    moteur de comparaison et de classification
    analyze.ts    fiche de synthèse
    assistant.ts  questions/réponses par extraits
    db.ts         stockage IndexedDB
    site.ts       navigation, adresses de dons, configuration publicité
tests/engine.test.ts   tests du moteur (comparaison, analyse, assistant, adresses de dons)
```

## Installation et lancement

Prérequis : Node.js 20.9+ (testé avec Node 24).

```bash
npm install
npm run dev        # http://localhost:3000
```

Autres commandes :

```bash
npm run build      # build de production (copie aussi le worker pdf.js dans public/)
npm start          # sert le build
npm test           # tests du moteur (node:test + tsx)
npm run lint
npm run typecheck
```

Le worker pdf.js est copié automatiquement depuis `node_modules` vers `public/pdf.worker.min.mjs` (`predev` / `prebuild`) : sa
version correspond toujours à la bibliothèque installée.

## Déploiement sur Netlify (site actuel : https://contract-radar-fr.netlify.app)

`netlify.toml` contient la commande de build (export statique, `STATIC_EXPORT=1`), le dossier publié (`out/`) et les en-têtes
de sécurité. Mise à jour depuis la CLI :

```powershell
$env:STATIC_EXPORT='1'; npm run build
npx netlify-cli deploy --dir out --prod --no-build
```

Après la création du projet, vérifiez que la visibilité est sur **Public** (Project configuration › General › Visitor access) :
un nouveau projet peut être créé en mode privé (erreur 401 pour les visiteurs).

## Déploiement sur Vercel (offre Hobby)

1. Poussez le projet sur un dépôt GitHub.
2. Sur [vercel.com/new](https://vercel.com/new), importez le dépôt. Vercel détecte Next.js : aucun réglage à modifier.
3. Laissez les variables d'environnement vides (aucune n'est requise). Déployez.

Variante sans dépôt GitHub (déploiement de fichiers statiques depuis la CLI, utile si le build local de la CLI Vercel échoue,
par exemple `EPERM ... symlink` sous Windows) :

```powershell
$env:STATIC_EXPORT='1'; npm run build          # génère out/ (export statique, sans cacheComponents)
Copy-Item vercel.static.json out/vercel.json   # en-têtes de sécurité + URL propres
npx vercel deploy out --prod                   # ou --temporary, sans compte (expire après 60 min)
```

Compatibilité Hobby vérifiée (novembre 2026) : toutes les pages sont statiques, il n'y a aucune fonction serveur, aucune base de
données ni stockage cloud. La consommation se limite à la bande passante des fichiers statiques (guide d'usage Hobby : 100 Go de
transfert / mois). L'OCR télécharge ses fichiers depuis jsDelivr, pas depuis Vercel.

## Publicité

Des emplacements Google AdSense sont prévus (`src/components/AdSlot.tsx`), **désactivés par défaut**.

**Important — conditions Vercel :** les conditions d'utilisation de Vercel (section « Hobby Plan ») réservent l'offre Hobby à un
*usage personnel ou non commercial*. Afficher des publicités pour générer des revenus relève d'un usage commercial : **ne les activez
pas sur Vercel Hobby.** Pour les activer, passez à un plan qui l'autorise (Vercel Pro) ou un autre hébergeur dont l'offre gratuite
permet un usage commercial, puis :

```bash
NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
NEXT_PUBLIC_ADSENSE_SLOT=1234567890
```

Garde-fous intégrés, à conserver :

- les emplacements n'apparaissent que sur l'accueil, « À propos » et « Soutenir », **jamais** sur les pages qui traitent des documents ;
- le script AdSense n'est chargé qu'**après accord explicite** du visiteur (choix modifiable dans « Confidentialité ») ;
- une fois le script chargé, toute navigation interne recharge entièrement la page (`AppLink`), pour qu'un script tiers ne s'exécute
  jamais à côté d'un contrat ;
- dans l'UE, AdSense exige en plus une plateforme de gestion du consentement certifiée par Google (CMP) pour les annonces
  personnalisées : à configurer dans votre compte AdSense avant activation.

Les dons volontaires (PayPal, crypto) restent la source de financement principale ; aucune fonctionnalité n'est bloquée.

## Confidentialité et sécurité

- Traitement 100 % local (extraction, comparaison, analyse, assistant). Pas de compte, pas d'analytics, pas d'envoi de documents.
- Stockage IndexedDB sur l'appareil, suppression unitaire ou totale.
- Validation des fichiers par **signature binaire** (un `.exe` renommé en `.pdf` est refusé), taille max 25 Mo, 300 pages PDF.
- Texte extrait affiché en texte brut (aucun HTML d'un document n'est rendu). pdf.js sans XFA ni évaluation de code.
- En-têtes de sécurité : `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`.
- Seule ressource externe à l'exécution : les fichiers du moteur OCR (jsDelivr), uniquement si vous importez une image ou un PDF
  scanné. L'image elle-même n'est jamais envoyée.

## Limites connues (et solutions réalistes)

- **Analyse par règles, pas par IA générative.** Choix délibéré : résultats vérifiables, aucun coût, aucun envoi de données. Une
  formulation inhabituelle peut échapper à la détection ; le niveau d'importance est une estimation.
- **Pas de surveillance automatique.** Un site statique ne peut pas visiter des pages en arrière-plan, et la plupart des sites bloquent
  la lecture inter-domaines (CORS). Une vérification automatique demanderait un serveur planifié (Vercel Cron + fonction de
  récupération), ce qui pose des questions de conditions d'utilisation des sites visés : non implémenté volontairement.
- **IA externe optionnelle (non incluse).** Architecture possible : une Vercel Function `/api/ask` recevant uniquement les extraits
  pertinents, clé d'API en variable d'environnement côté serveur, consentement explicite de l'utilisateur à chaque envoi. Coût :
  facturation à l'usage du fournisseur d'IA (quelques centimes par question sur un long contrat). Le site doit rester utilisable sans.
- PDF à colonnes ou tableaux : ordre d'extraction parfois imparfait. OCR : vérifier les chiffres sur l'original.

## Avertissement

CONTRACT RADAR fournit une aide à la lecture. Il ne constitue pas un conseil juridique et ne remplace pas un professionnel du droit.
