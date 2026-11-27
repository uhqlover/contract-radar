import { extractDates, extractDurations, extractMoney, RISK_PATTERNS, uniqBy } from "./rules";
import { refOf, segment } from "./text";
import type { AttentionPoint, SummaryField, Unit } from "./types";

interface FieldDef {
  key: string;
  label: string;
  /** Motifs (texte normalisé) avec un poids. */
  patterns: [RegExp, number][];
  /** Score minimal pour retenir un extrait. */
  min?: number;
  value?: (units: Unit[]) => string | null;
}

const money = (units: Unit[]) => {
  const vals = uniqBy(units.flatMap((u) => extractMoney(u.text)), (m) => m.raw.replace(/\s/g, ""));
  return vals.length ? vals.slice(0, 5).map((m) => m.raw).join(" · ") : null;
};
const durations = (units: Unit[]) => {
  const vals = uniqBy(units.flatMap((u) => extractDurations(u.text)), (d) => d.raw);
  return vals.length ? vals.slice(0, 4).map((d) => d.raw).join(" · ") : null;
};

const FIELDS: FieldDef[] = [
  {
    key: "price",
    label: "Prix",
    patterns: [[/\b(prix|tarif\w*|montant|redevance|cout|price|fee|pricing)\b/, 2], [/€|\$|£|\beuros?\b/, 2], [/\b(ttc|ht|par mois|mensuel\w*|annuel\w*|per month|per year)\b/, 1]],
    min: 3,
    value: money,
  },
  {
    key: "duration",
    label: "Durée",
    patterns: [[/\b(duree|engagement|periode (initiale|minimale)|conclu pour|term of|initial term)\b/, 3], [/\b\d+\s?(mois|ans?|annees?|months?|years?)\b/, 2], [/\bindetermine\w*\b/, 2]],
    min: 3,
    value: (units) => {
      if (units.some((u) => /duree indeterminee|indefinite/.test(u.norm))) return "Durée indéterminée mentionnée";
      return durations(units);
    },
  },
  {
    key: "renewal",
    label: "Renouvellement",
    patterns: [[/\b(renouvel\w*|reconduction|reconduit\w*|tacite\w*|auto-?renew\w*|renew\w*)\b/, 3], [/\b(echeance|anniversaire|expiration)\b/, 1]],
    min: 3,
    value: (units) => {
      const auto = units.some((u) => RISK_PATTERNS[1].re.test(u.norm));
      const dates = units.flatMap((u) => extractDates(u.text));
      const d = durations(units);
      const parts = [auto ? "Renouvellement automatique mentionné" : "Renouvellement mentionné"];
      if (dates.length) parts.push(`date(s) repérée(s) : ${dates.slice(0, 3).join(", ")}`);
      else parts.push("date de renouvellement non identifiée");
      if (d) parts.push(`durée(s) : ${d}`);
      return parts.join(" — ");
    },
  },
  {
    key: "termination",
    label: "Résiliation",
    patterns: [[/\b(resili\w*|mettre fin|met fin|terminat\w*|cancel\w*|desabonn\w*)\b/, 3], [/\b(preavis|lettre recommandee|notice)\b/, 2]],
    min: 3,
    value: (units) => {
      const d = durations(units);
      const recommande = units.some((u) => /lettre recommandee|recommande avec/.test(u.norm));
      const parts: string[] = [];
      if (d) parts.push(`délai(s) repéré(s) : ${d}`);
      if (recommande) parts.push("lettre recommandée mentionnée");
      return parts.length ? parts.join(" — ") : "Modalités décrites dans les extraits ci-dessous";
    },
  },
  {
    key: "refund",
    label: "Remboursement",
    patterns: [[/\b(rembours\w*|refund\w*|retractation|withdrawal)\b/, 3]],
    min: 3,
    value: (units) => {
      if (units.some((u) => RISK_PATTERNS[0].re.test(u.norm))) return "Remboursement exclu ou limité (selon les extraits)";
      const d = durations(units);
      return d ? `délai(s) repéré(s) : ${d}` : "Conditions décrites dans les extraits ci-dessous";
    },
  },
  {
    key: "client",
    label: "Obligations du client",
    patterns: [[/\b(le client|l'utilisateur|l'abonne|le souscripteur|l'acheteur|vous|customer|user|subscriber)\b/, 2], [/\b(s'engage\w*|est tenu|doit|devra|s'interdit|oblig\w*|shall|must|agrees? to)\b/, 2]],
    min: 4,
  },
  {
    key: "provider",
    label: "Obligations du fournisseur",
    patterns: [[/\b(le prestataire|le fournisseur|la societe|le vendeur|l'editeur|nous|provider|supplier|company|we)\b/, 2], [/\b(s'engage\w*|est tenu|doit|devra|fournir|assure\w*|met a disposition|oblig\w*|shall|will provide)\b/, 2]],
    min: 4,
  },
  {
    key: "penalty",
    label: "Pénalités",
    patterns: [[/\b(penalit\w*|clause penale|indemnite (forfaitaire|de resiliation)|majoration|interets? de retard|frais de (resiliation|recouvrement|retard)|penalt\w*|late fee)\b/, 4]],
    min: 4,
    value: money,
  },
  {
    key: "warranty",
    label: "Garanties",
    patterns: [[/\b(garanti\w*|warrant\w*|guarantee\w*|sla)\b/, 3], [/\b(conformite|vices caches|disponibilite)\b/, 1]],
    min: 3,
    value: durations,
  },
  {
    key: "liability",
    label: "Responsabilité",
    patterns: [[/\b(responsabilit\w*|liabilit\w*|liable)\b/, 3], [/\b(dommages?|plafon\w*|limitee?|exclu\w*)\b/, 1]],
    min: 3,
  },
];

function scoreUnit(u: Unit, def: FieldDef): number {
  if (u.heading) return 0;
  let s = 0;
  for (const [re, w] of def.patterns) if (re.test(u.norm)) s += w;
  // Petit bonus si la section porte le même thème.
  if (u.section) {
    const sec = u.section.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    if (def.patterns.some(([re]) => re.test(sec))) s += 1;
  }
  return s;
}

export function analyzeDocument(pages: string[]): { fields: SummaryField[]; attention: AttentionPoint[]; units: number } {
  const units = segment(pages);
  const fields: SummaryField[] = FIELDS.map((def) => {
    const ranked = units
      .map((u) => ({ u, s: scoreUnit(u, def) }))
      .filter((x) => x.s >= (def.min ?? 3))
      .sort((a, b) => b.s - a.s || a.u.id - b.u.id)
      .slice(0, 3)
      .map((x) => x.u)
      .sort((a, b) => a.id - b.id);
    if (!ranked.length) return { key: def.key, label: def.label, value: null, excerpts: [] };
    const value = def.value ? def.value(ranked) : `${ranked.length} passage(s) pertinent(s) repéré(s)`;
    return {
      key: def.key,
      label: def.label,
      value: value ?? `${ranked.length} passage(s) pertinent(s) repéré(s), valeur chiffrée non identifiée`,
      excerpts: ranked.map((u) => ({ text: u.text, ref: refOf(u) ?? {} })),
    };
  });

  const attention: AttentionPoint[] = [];
  for (const rp of RISK_PATTERNS) {
    const hits = units.filter((u) => !u.heading && rp.re.test(u.norm)).slice(0, 2);
    for (const u of hits) attention.push({ label: rp.label, explanation: rp.explanation, severity: rp.severity, excerpt: { text: u.text, ref: refOf(u) ?? {} } });
  }
  // Clauses importantes : modification unilatérale & co. en tête.
  attention.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "critical" ? -1 : 1));
  return { fields, attention, units: units.length };
}
