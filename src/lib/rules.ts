import type { CategoryKey } from "./types";

/**
 * Règles de détection — appliquées sur du texte NORMALISÉ
 * (minuscules, sans accents). Français + anglais courant.
 */
export const CATEGORIES: Record<CategoryKey, { label: string; re: RegExp }> = {
  price: {
    label: "Prix / tarif",
    re: /\b(prix|tarif\w*|montant|cout|redevance|abonnement mensuel|frais|ttc|ht|euros?|eur|price|fee|fees|pricing|cost|charge[sd]?)\b|€|\$|£/,
  },
  payment: {
    label: "Paiement / facturation",
    re: /\b(paiement|payer|payable|factur\w*|prelevement|echeance|reglement|acompte|invoice|billing|payment)\b/,
  },
  duration: {
    label: "Durée / engagement",
    re: /\b(engagement|periode (initiale|minimale)|duree (du contrat|de l'abonnement|d'engagement|initiale|minimale|indeterminee|determinee|de validite)|conclu\w* pour|engage(e|s)? pour|pendant une periode|term of|minimum term|initial term|commitment)\b/,
  },
  renewal: {
    label: "Renouvellement automatique",
    re: /\b(renouvel\w*|reconduction|reconduit\w*|tacite\w*|auto-?renew\w*|renew\w*|automatically extended)\b/,
  },
  termination: {
    label: "Résiliation",
    re: /\b(resili\w*|preavis|rupture|mettre fin|met fin|terminat\w*|cancel\w*|annulation|desabonn\w*|notice period)\b/,
  },
  refund: {
    label: "Remboursement",
    re: /\b(rembours\w*|refund\w*|retractation|money back)\b/,
  },
  liability: {
    label: "Responsabilité",
    re: /\b(responsabilit\w*|responsable|dommages?|prejudice\w*|liabilit\w*|liable|indemnif\w*|force majeure)\b/,
  },
  obligation: {
    label: "Obligations",
    re: /\b(s'engage\w*|est tenu|sont tenus|doit|doivent|devra|devront|oblig\w*|interdit\w*|s'interdit|shall|must|is required to|agrees? to)\b/,
  },
  penalty: {
    label: "Pénalités",
    re: /\b(penalit\w*|indemnite (forfaitaire|de resiliation)|clause penale|majoration|interets? de retard|frais de (resiliation|recouvrement|retard|dossier)|penalt\w*|late fee|liquidated damages)\b/,
  },
  warranty: {
    label: "Garanties",
    re: /\b(garanti\w*|warrant\w*|guarantee\w*|sla|disponibilite|conformite)\b/,
  },
  unilateral: {
    label: "Modification unilatérale",
    re: /\b(se reserve le droit|a tout moment|sans preavis|sans notification|unilateral\w*|discretion|at any time|without notice|may modify|reserves the right)\b/,
  },
  data: {
    label: "Données personnelles",
    re: /\b(donnees personnelles|donnees a caractere personnel|rgpd|cookies?|partenaires commerciaux|personal data|gdpr|third parties|tiers)\b/,
  },
  jurisdiction: {
    label: "Litiges / juridiction",
    re: /\b(tribunal|tribunaux|juridiction|competence|arbitrag\w*|mediat\w*|droit applicable|loi applicable|governing law|arbitration|class action|action collective)\b/,
  },
};

/** Formulations défavorables : leur apparition est souvent critique. */
export const RISK_PATTERNS: { re: RegExp; label: string; explanation: string; severity: "critical" | "watch" }[] = [
  { re: /\b(non remboursables?|aucun remboursement|pas de remboursement|(ne|n') ?(sont|est|seront|sera) pas remboursables?|ne (sera|seront|pourra|pourront) (pas |en aucun cas )?(faire l'objet d'un |donner lieu a (un |aucun )?)?rembours|no refunds?|non-refundable)\b/, label: "Absence de remboursement", explanation: "Le texte semble exclure ou limiter fortement les remboursements.", severity: "critical" },
  { re: /\b(tacite reconduction|reconduit tacitement|renouvel\w* (automatiquement|tacitement|de plein droit)|automatically renew\w*|auto-?renew\w*)\b/, label: "Renouvellement automatique", explanation: "Le contrat semble se renouveler sans action de votre part : vérifiez la date limite pour résilier.", severity: "watch" },
  { re: /\b(se reserve le droit de (modifier|changer|suspendre|resilier)|peut modifier .{0,40}a tout moment|sans preavis|reserves the right to (modify|change)|at any time without notice)\b/, label: "Modification unilatérale possible", explanation: "Le fournisseur semble pouvoir modifier le contrat ou le service de son côté.", severity: "critical" },
  { re: /\b(decline toute responsabilite|en aucun cas (etre )?tenu\w* (pour )?responsable|exclu\w* (toute|de) (sa |la )?responsabilite|responsabilite (est |sera )?limitee|shall not be liable|in no event)\b/, label: "Limitation de responsabilité", explanation: "La responsabilité du fournisseur semble exclue ou plafonnée.", severity: "watch" },
  { re: /\b(penalit\w*|clause penale|indemnite forfaitaire|frais de resiliation|interets de retard|majoration|liquidated damages|early termination fee)\b/, label: "Pénalités ou frais", explanation: "Des pénalités ou frais supplémentaires semblent prévus.", severity: "watch" },
  { re: /\b(arbitrage|renonce\w* a (toute )?action collective|class action waiver|binding arbitration)\b/, label: "Arbitrage / renonciation", explanation: "Les litiges pourraient être traités hors tribunal, ou certaines actions exclues.", severity: "watch" },
  { re: /\b(engagement (minimum|minimal|ferme)|periode (initiale|minimale) (d'engagement )?de|minimum term|engage(e|s)? pour une (duree|periode) (de|minimale))\b/, label: "Engagement de durée", explanation: "Une durée minimale d'engagement semble prévue : une résiliation anticipée peut avoir un coût.", severity: "watch" },
  { re: /\b(partag\w* .{0,40}(partenaires|tiers)|ced\w* .{0,30}donnees|sell .{0,20}data|vend\w* .{0,30}donnees)\b/, label: "Partage de données", explanation: "Vos données pourraient être partagées avec des tiers.", severity: "watch" },
  { re: /\b(preavis de \d+|notice period of \d+|au moins \d+ (jours|mois) avant)\b/, label: "Délai de préavis", explanation: "Un délai de préavis encadre la résiliation : notez-le.", severity: "watch" },
];

const NUM_WORDS: Record<string, number> = {
  un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10,
  onze: 11, douze: 12, quinze: 15, trente: 30, soixante: 60, quatre_vingt_dix: 90,
  one: 1, two: 2, three: 3, four: 4, five: 5, six_en: 6, twelve: 12, thirty: 30, sixty: 60, ninety: 90,
};

function parseNumber(s: string): number {
  const w = s.trim().replace(/[- ]/g, "_");
  if (w in NUM_WORDS) return NUM_WORDS[w];
  // 1 234,56 | 1.234,56 | 1,234.56 | 12.5
  let n = s.replace(/\s/g, "");
  if (/,\d{1,2}$/.test(n)) n = n.replace(/\./g, "").replace(",", ".");
  else n = n.replace(/,/g, "");
  return Number(n);
}

const NUM = String.raw`\d{1,3}(?:[ .,]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?`;
const MONEY_RE = new RegExp(
  String.raw`(?:(€|\$|£|eur|usd|gbp)\s?(${NUM}))|(?:(${NUM})\s?(€|\$|£|euros?|eur|usd|dollars?|gbp|livres?)(?![a-z]))`,
  "gi",
);
const PERCENT_RE = new RegExp(String.raw`(${NUM})\s?(%|pour ?cent|percent)`, "gi");
const DURATION_RE =
  /\b(\d{1,4}|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|quinze|trente|soixante|quatre-vingt-dix|one|two|three|four|five|twelve|thirty|sixty|ninety)\s?(jours?|j\b|semaines?|mois|ans?|annees?|heures?|days?|weeks?|months?|years?|hours?)\b/gi;

export interface MoneyValue {
  amount: number;
  currency: string;
  raw: string;
}

function currencyOf(sym: string): string {
  const s = sym.toLowerCase();
  if (s === "€" || s.startsWith("eur")) return "EUR";
  if (s === "$" || s === "usd" || s.startsWith("dollar")) return "USD";
  if (s === "£" || s === "gbp" || s.startsWith("livre")) return "GBP";
  return s.toUpperCase();
}

/** Extrait les montants (sur texte brut ou normalisé). */
export function extractMoney(text: string): MoneyValue[] {
  const out: MoneyValue[] = [];
  for (const m of text.matchAll(MONEY_RE)) {
    const sym = m[1] ?? m[4];
    const num = m[2] ?? m[3];
    const amount = parseNumber(num);
    if (!Number.isFinite(amount)) continue;
    out.push({ amount, currency: currencyOf(sym), raw: m[0].trim() });
  }
  return out;
}

export function extractPercents(text: string): { value: number; raw: string }[] {
  return [...text.matchAll(PERCENT_RE)].map((m) => ({ value: parseNumber(m[1]), raw: m[0].trim() }));
}

const UNIT_DAYS: [RegExp, number, string][] = [
  [/^(heures?|hours?)$/, 1 / 24, "heure"],
  [/^(jours?|j|days?)$/, 1, "jour"],
  [/^(semaines?|weeks?)$/, 7, "semaine"],
  [/^(mois|months?)$/, 30, "mois"],
  [/^(ans?|annees?|years?)$/, 365, "an"],
];

export interface DurationValue {
  days: number;
  raw: string;
}

export function extractDurations(text: string): DurationValue[] {
  const norm = text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const out: DurationValue[] = [];
  for (const m of norm.matchAll(DURATION_RE)) {
    const n = parseNumber(m[1]);
    const unit = UNIT_DAYS.find(([re]) => re.test(m[2]));
    if (!unit || !Number.isFinite(n)) continue;
    out.push({ days: n * unit[1], raw: m[0].trim() });
  }
  return out;
}

const MONTHS = "janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre|january|february|march|april|may|june|july|august|september|october|november|december";
const DATE_RE = new RegExp(
  String.raw`\b(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}-\d{2}-\d{2}|(?:1er|\d{1,2})\s(?:${MONTHS})\s\d{4}|(?:${MONTHS})\s\d{1,2},?\s\d{4})\b`,
  "gi",
);

export function extractDates(text: string): string[] {
  const norm = text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return [...new Set([...norm.matchAll(DATE_RE)].map((m) => m[0]))];
}

export function detectCategories(norm: string): CategoryKey[] {
  return (Object.keys(CATEGORIES) as CategoryKey[]).filter((k) => CATEGORIES[k].re.test(norm));
}

/** Présence d'une négation / restriction (pour détecter les inversions de sens). */
export function negationScore(norm: string): number {
  return (norm.match(/\b(ne|n'|pas|aucun\w*|jamais|sans|non|exclu\w*|not|no|never|without)\b/g) ?? []).length;
}

/** Verbes de permission vs d'obligation (« peut » devenu « doit », etc.). */
export function modality(norm: string): { may: number; must: number } {
  return {
    may: (norm.match(/\b(peut|peuvent|pourra|pourront|may|can|est libre)\b/g) ?? []).length,
    must: (norm.match(/\b(doit|doivent|devra|devront|est tenu|sont tenus|s'engage|shall|must)\b/g) ?? []).length,
  };
}

export function fmtMoney(v: MoneyValue): string {
  return v.raw;
}

export function uniqBy<T>(arr: T[], key: (t: T) => string): T[] {
  const seen = new Set<string>();
  return arr.filter((x) => {
    const k = key(x);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
