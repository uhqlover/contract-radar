import type { ExtractedDoc } from "./types";

/**
 * Documents d'EXEMPLE entièrement fictifs (service « NovaStream » inventé),
 * proposés pour essayer l'outil. Ils ne proviennent d'aucun utilisateur ni d'aucune entreprise réelle.
 */
const V1 = `CONDITIONS GÉNÉRALES D'ABONNEMENT — NOVASTREAM (EXEMPLE FICTIF)
Version du 1er mars 2025

Article 1 – Objet
Les présentes conditions régissent l'abonnement au service de streaming NovaStream proposé par la société fictive Nova Médias.

Article 2 – Prix
L'abonnement Standard est facturé 9,99 € TTC par mois. Le prix est payable d'avance par prélèvement mensuel.

Article 3 – Durée
L'abonnement est conclu pour une durée d'un mois. Il prend fin à l'issue de cette période sauf nouvelle souscription par le Client.

Article 4 – Résiliation
Le Client peut résilier son abonnement à tout moment depuis son espace en ligne. La résiliation prend effet à la fin du mois en cours, sans frais.

Article 5 – Remboursement
En cas d'interruption du service supérieure à 48 heures, le Client est remboursé au prorata de la durée d'interruption.

Article 6 – Responsabilité
Nova Médias est responsable de la bonne exécution du service conformément au Code de la consommation.

Article 7 – Garantie de qualité
Nova Médias garantit une disponibilité du service de 99 % par mois.

Article 8 – Données personnelles
Les données du Client sont utilisées uniquement pour la gestion de son abonnement.`;

const V2 = `CONDITIONS GÉNÉRALES D'ABONNEMENT — NOVASTREAM (EXEMPLE FICTIF)
Version du 1er septembre 2025

Article 1 – Objet
Les présentes conditions régissent l'abonnement au service de streaming NovaStream proposé par la société fictive Nova Médias.

Article 2 – Prix
L'abonnement Standard est facturé 12,99 € TTC par mois. Le prix est payable d'avance par prélèvement mensuel.

Article 3 – Durée
L'abonnement est conclu pour une période initiale d'engagement de 12 mois. À son terme, il est renouvelé par tacite reconduction pour une durée identique.

Article 4 – Résiliation
Le Client peut résilier son abonnement par lettre recommandée avec un préavis de 30 jours avant l'échéance. Toute résiliation anticipée pendant la période d'engagement entraîne des frais de résiliation de 49 €.

Article 5 – Remboursement
Les sommes versées ne sont pas remboursables, y compris en cas d'interruption du service.

Article 6 – Responsabilité
Nova Médias ne pourra en aucun cas être tenue responsable des interruptions du service, quelle qu'en soit la cause.

Article 7 – Garantie de qualité
Nova Médias s'efforce d'assurer une disponibilité du service, sans garantie de résultat.

Article 8 – Données personnelles
Les données du Client sont utilisées pour la gestion de son abonnement et peuvent être partagées avec nos partenaires commerciaux.

Article 9 – Modifications
Nova Médias se réserve le droit de modifier les présentes conditions et ses tarifs à tout moment.

Article 10 – Obligations du Client
Le Client s'engage à ne pas partager ses identifiants avec plus de deux personnes de son foyer.`;

const mk = (name: string, text: string): ExtractedDoc => ({ name, kind: "paste", size: text.length, pages: [text], warnings: [], ocr: false });

export const SAMPLE_OLD = () => mk("Exemple fictif — CGA v1 (mars)", V1);
export const SAMPLE_NEW = () => mk("Exemple fictif — CGA v2 (septembre)", V2);
