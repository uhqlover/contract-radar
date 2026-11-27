import { CATEGORIES, extractDurations, extractMoney, RISK_PATTERNS } from "./rules";
import { normalize, refOf, tokens } from "./text";
import type { CategoryKey, Change, Excerpt, Unit } from "./types";

export interface AssistantContext {
  units: Unit[];
  /** Si le contexte est une comparaison : unités de l'ancienne version et changements. */
  oldUnits?: Unit[];
  changes?: Change[];
}

export interface Citation extends Excerpt {
  label?: string;
}

export interface AssistantAnswer {
  text: string;
  found: boolean;
  citations: Citation[];
  changes?: Change[];
}

/** Intentions reconnues : mots de la question → catégorie du document. */
const INTENTS: { cat: CategoryKey; re: RegExp; topic: string }[] = [
  { cat: "renewal", re: /renouvel|reconduct|tacite|renew/, topic: "le renouvellement" },
  { cat: "termination", re: /resili|resilier|mettre fin|arreter|annuler|desabonn|preavis|cancel|terminat|quitter/, topic: "la résiliation" },
  { cat: "refund", re: /rembours|retract|refund/, topic: "le remboursement" },
  { cat: "price", re: /prix|tarif|cout|coute|combien|montant|payer|frais|price|cost|fee/, topic: "le prix" },
  { cat: "duration", re: /duree|engagement|combien de temps|periode|engage/, topic: "la durée d'engagement" },
  { cat: "penalty", re: /penalit|amende|sanction|majoration|retard/, topic: "les pénalités" },
  { cat: "warranty", re: /garanti|warrant|sla/, topic: "les garanties" },
  { cat: "liability", re: /responsab|dommage|liab/, topic: "la responsabilité" },
  { cat: "obligation", re: /obligation|dois|doit|tenu|engage a/, topic: "les obligations" },
  { cat: "data", re: /donnee|rgpd|vie privee|cookie|privacy|data/, topic: "les données personnelles" },
  { cat: "jurisdiction", re: /litige|tribunal|juridiction|arbitrag|loi applicable/, topic: "les litiges" },
  { cat: "payment", re: /paiement|factur|prelevement|payment|billing/, topic: "le paiement" },
];

const CHANGE_RE = /chang|modifi|nouvelle version|nouveau|nouvelle|difference|evolu|ajout|supprim|retir|diff/;
const ATTENTION_RE = /verifier|attention|risque|danger|pieg|important|surveiller|prudent|mefi|abusi/;

function bm25(units: Unit[], query: string[]): { u: Unit; s: number }[] {
  const N = units.length || 1;
  const docs = units.map((u) => tokens(u.norm));
  const avg = docs.reduce((s, d) => s + d.length, 0) / N || 1;
  const df = new Map<string, number>();
  for (const d of docs) for (const w of new Set(d)) df.set(w, (df.get(w) ?? 0) + 1);
  const k1 = 1.4;
  const b = 0.75;
  return units
    .map((u, i) => {
      const d = docs[i];
      let s = 0;
      for (const q of new Set(query)) {
        // correspondance par préfixe pour gérer « résilier / résiliation »
        const stem = q.length > 5 ? q.slice(0, 5) : q;
        const tf = d.filter((w) => w === q || (stem.length >= 5 && w.startsWith(stem))).length;
        if (!tf) continue;
        const n = df.get(q) ?? [...df.keys()].filter((w) => stem.length >= 5 && w.startsWith(stem)).reduce((s2, w) => s2 + (df.get(w) ?? 0), 0);
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
        s += (idf * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.length) / avg));
      }
      return { u, s: u.heading ? s * 0.4 : s };
    })
    .filter((x) => x.s > 0)
    .sort((a, b2) => b2.s - a.s);
}

const QUESTION_STOP = new Set("quel quelle quels quelles est-ce est ce que qu comment combien pourquoi quand ou contrat document texte dois je j peux prevoit prevu y-a-t-il t il existe-t-il clause clauses conditions".split(" "));

const cite = (u: Unit, label?: string): Citation => ({ text: u.text, ref: refOf(u) ?? {}, label });

export function answerQuestion(question: string, ctx: AssistantContext): AssistantAnswer {
  const q = normalize(question);
  if (q.length < 3) return { text: "Posez une question un peu plus précise sur le document.", found: false, citations: [] };
  const intents = INTENTS.filter((i) => i.re.test(q));
  const asksChanges = CHANGE_RE.test(q);

  // 1) Questions sur les changements (comparaison uniquement)
  if (asksChanges && ctx.changes) {
    let list = ctx.changes;
    if (intents.length) {
      const cats = new Set<string>(intents.map((i) => i.cat));
      if (cats.has("price")) cats.add("penalty");
      list = list.filter((c) => c.findings.some((f) => cats.has(f.category)));
    }
    const ordered = [...list].sort((a, b) => sevRank(b.severity) - sevRank(a.severity)).slice(0, 6);
    if (!ordered.length) {
      const topic = intents.map((i) => i.topic).join(", ");
      return {
        found: false,
        citations: [],
        text: intents.length
          ? `Je n'ai détecté aucun changement concernant ${topic} entre les deux versions. Cela ne garantit pas l'absence de changement : une formulation inhabituelle peut échapper à la détection automatique.`
          : "Aucun changement n'a été détecté entre les deux versions.",
      };
    }
    const crit = list.filter((c) => c.severity === "critical").length;
    const head = intents.length
      ? `J'ai repéré ${list.length} changement(s) concernant ${intents.map((i) => i.topic).join(", ")}, dont ${crit} classé(s) critique(s). Les plus importants :`
      : `${ctx.changes.length} changement(s) détecté(s), dont ${crit} critique(s). Les plus importants :`;
    return { found: true, text: head, citations: [], changes: ordered };
  }

  // 2) « Quelles clauses dois-je vérifier ? »
  if (ATTENTION_RE.test(q) && !intents.length) {
    const hits: Citation[] = [];
    for (const rp of RISK_PATTERNS) {
      const u = ctx.units.find((x) => !x.heading && rp.re.test(x.norm));
      if (u) hits.push(cite(u, rp.label));
    }
    if (ctx.changes) {
      const crit = ctx.changes.filter((c) => c.severity === "critical").slice(0, 4);
      if (crit.length) return { found: true, text: `Commencez par les ${crit.length} changement(s) critique(s) détecté(s), puis les clauses sensibles ci-dessous.`, citations: hits.slice(0, 5), changes: crit };
    }
    if (!hits.length) return { found: false, citations: [], text: "Je n'ai repéré aucune des clauses sensibles que je sais détecter (renouvellement tacite, pénalités, exclusion de remboursement, modification unilatérale…). Une relecture complète reste nécessaire." };
    return { found: true, text: `Voici ${hits.length} clause(s) qui méritent une lecture attentive, avec le passage correspondant :`, citations: hits.slice(0, 6) };
  }

  // 3) Questions thématiques ou libres : recherche dans le texte
  const queryTokens = tokens(q).filter((t) => !QUESTION_STOP.has(t));
  let candidates: { u: Unit; s: number }[] = [];
  if (intents.length) {
    const res = intents.map((i) => CATEGORIES[i.cat].re);
    candidates = ctx.units
      .filter((u) => !u.heading && res.some((re) => re.test(u.norm)))
      .map((u) => ({ u, s: 1 + bm25([u], queryTokens).reduce((s, x) => s + x.s, 0) }))
      .sort((a, b) => b.s - a.s);
  }
  if (!candidates.length) candidates = bm25(ctx.units, queryTokens);
  const top = candidates.slice(0, 3).map((x) => x.u).sort((a, b) => a.id - b.id);

  if (!top.length || (candidates[0].s < 1.2 && !intents.length)) {
    return { found: false, citations: [], text: "Je n'ai pas trouvé de passage répondant à cette question dans le document. L'information est peut-être absente, ou formulée autrement : essayez d'autres mots, ou relisez le document." };
  }

  const joined = normalize(top.map((u) => u.text).join(" "));
  const main = intents[0]?.cat;
  let text = "Voici les passages du document les plus proches de votre question. Lisez-les pour confirmer :";
  if (main === "renewal") {
    text = RISK_PATTERNS[1].re.test(joined)
      ? "Oui, le document semble prévoir un renouvellement automatique (tacite reconduction ou équivalent). Vérifiez l'échéance et le délai pour résilier avant celle-ci :"
      : "Le document parle de renouvellement, mais je n'ai pas détecté de formulation explicite de renouvellement automatique. Lisez les passages :";
  } else if (main === "price") {
    const m = [...new Set(top.flatMap((u) => extractMoney(u.text)).map((x) => x.raw))];
    text = m.length ? `Montant(s) mentionné(s) : ${m.slice(0, 5).join(", ")}. Vérifiez à quoi chacun s'applique :` : "Des passages traitent du prix, mais sans montant chiffré détecté :";
  } else if (main === "termination") {
    const d = [...new Set(top.flatMap((u) => extractDurations(u.text)).map((x) => x.raw))];
    text = d.length ? `Les conditions de résiliation mentionnent ces délais : ${d.join(", ")}. Détails :` : "Voici les passages décrivant la résiliation :";
  } else if (main === "refund") {
    text = RISK_PATTERNS[0].re.test(joined) ? "Le document semble exclure ou limiter les remboursements :" : "Voici les passages concernant le remboursement :";
  } else if (main === "duration") {
    const d = [...new Set(top.flatMap((u) => extractDurations(u.text)).map((x) => x.raw))];
    text = d.length ? `Durée(s) repérée(s) : ${d.join(", ")}. Passages :` : "Voici les passages traitant de la durée :";
  } else if (intents.length) {
    text = `Voici les passages concernant ${intents.map((i) => i.topic).join(", ")} :`;
  }
  if (asksChanges && !ctx.changes && /version|chang|modifi|difference/.test(q)) {
    text = "Ce contexte contient un seul document : je ne peux pas dire ce qui a changé. Pour cela, choisissez une comparaison. " + text;
  }
  return { found: true, text, citations: top.map((u) => cite(u)) };
}

function sevRank(s: string) {
  return s === "critical" ? 2 : s === "watch" ? 1 : 0;
}

export const SUGGESTIONS = [
  "Est-ce que ce contrat prévoit un renouvellement automatique ?",
  "Quelles sont les conditions de résiliation ?",
  "Qu'est-ce qui a changé dans cette nouvelle version ?",
  "Est-ce que le prix a changé ?",
  "Quelles clauses dois-je vérifier attentivement ?",
];
