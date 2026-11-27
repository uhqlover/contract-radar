import { diffArrays } from "diff";
import {
  CATEGORIES,
  detectCategories,
  extractDates,
  extractDurations,
  extractMoney,
  extractPercents,
  modality,
  negationScore,
  RISK_PATTERNS,
} from "./rules";
import { normalize, refOf, segment, similarity } from "./text";
import type { CategoryKey, Change, ChangeKind, CompareStats, Confidence, Finding, Severity, Unit } from "./types";

const RANK: Record<Severity, number> = { info: 0, watch: 1, critical: 2 };
const PAIR_THRESHOLD = 0.38;

interface Hunk {
  removed: Unit[];
  added: Unit[];
}

/** Aligne deux documents et produit la liste classée des changements. */
export function compareDocuments(pagesA: string[], pagesB: string[]): { changes: Change[]; stats: CompareStats } {
  const ua = segment(pagesA);
  const ub = segment(pagesB);
  const parts = diffArrays(
    ua.map((u) => u.norm),
    ub.map((u) => u.norm),
  );

  const hunks: Hunk[] = [];
  let ia = 0;
  let ib = 0;
  let current: Hunk | null = null;
  let unchangedChars = 0;
  let unchangedUnits = 0;
  for (const p of parts) {
    const n = p.value.length;
    if (p.removed) {
      current ??= { removed: [], added: [] };
      current.removed.push(...ua.slice(ia, ia + n));
      ia += n;
    } else if (p.added) {
      current ??= { removed: [], added: [] };
      current.added.push(...ub.slice(ib, ib + n));
      ib += n;
    } else {
      if (current) hunks.push(current);
      current = null;
      unchangedUnits += n;
      for (let k = 0; k < n; k++) unchangedChars += ua[ia + k].text.length;
      ia += n;
      ib += n;
    }
  }
  if (current) hunks.push(current);

  type Raw = { kind: ChangeKind; old?: Unit; neu?: Unit; sim?: number; order: number };
  const raws: Raw[] = [];
  const looseRemoved: Unit[] = [];
  const looseAdded: Unit[] = [];

  /**
   * Appariement glouton par similarité décroissante (phrases reformulées).
   * Bonus si les deux passages appartiennent au même article, même renuméroté
   * (« Article 11 – Droit applicable » ≡ « Article 10 – Droit applicable ») :
   * une clause réécrite en profondeur reste ainsi rapprochée de son ancienne version.
   */
  const pairUp = (removed: Unit[], added: Unit[], threshold: number, bonus: number) => {
    const pairs: { i: number; j: number; s: number; score: number }[] = [];
    if (removed.length * added.length <= 40000) {
      removed.forEach((r, i) =>
        added.forEach((a, j) => {
          if (!!r.heading !== !!a.heading) return;
          const s = similarity(r.norm, a.norm);
          const sameKey = r.heading ? sectionKey(r.text) === sectionKey(a.text) : !!r.section && !!a.section && sectionKey(r.section) === sectionKey(a.section);
          if (r.heading && !sameKey && s < 0.6) return;
          const score = s + (sameKey ? bonus : 0);
          if (score >= threshold) pairs.push({ i, j, s, score });
        }),
      );
    }
    pairs.sort((x, y) => y.score - x.score);
    const usedR = new Set<number>();
    const usedA = new Set<number>();
    for (const p of pairs) {
      if (usedR.has(p.i) || usedA.has(p.j)) continue;
      usedR.add(p.i);
      usedA.add(p.j);
      const old = removed[p.i];
      const neu = added[p.j];
      // Titre identique au numéro près : simple renumérotation, sans intérêt à afficher.
      if (old.heading && sectionKey(old.text) === sectionKey(neu.text) && sectionKey(old.text)) continue;
      raws.push({ kind: "modified", old, neu, sim: p.s, order: neu.id });
    }
    return { restR: removed.filter((_, i) => !usedR.has(i)), restA: added.filter((_, j) => !usedA.has(j)) };
  };

  for (const h of hunks) {
    const { restR, restA } = pairUp(h.removed, h.added, PAIR_THRESHOLD, 0.25);
    looseRemoved.push(...restR);
    looseAdded.push(...restA);
  }

  // Second passage sur tout le document : clauses réécrites ET déplacées / renumérotées.
  const global = pairUp(
    looseRemoved.filter((r) => !looseAdded.some((a) => a.norm === r.norm)),
    looseAdded.filter((a) => !looseRemoved.some((r) => r.norm === a.norm)),
    0.5,
    0.3,
  );
  const keepR = new Set([...global.restR.map((u) => u.id), ...looseRemoved.filter((r) => looseAdded.some((a) => a.norm === r.norm)).map((u) => u.id)]);
  const keepA = new Set([...global.restA.map((u) => u.id), ...looseAdded.filter((a) => looseRemoved.some((r) => r.norm === a.norm)).map((u) => u.id)]);
  looseRemoved.splice(0, looseRemoved.length, ...looseRemoved.filter((u) => keepR.has(u.id)));
  looseAdded.splice(0, looseAdded.length, ...looseAdded.filter((u) => keepA.has(u.id)));

  // Passages identiques déplacés ailleurs dans le document.
  const addedByNorm = new Map<string, Unit[]>();
  for (const a of looseAdded) addedByNorm.set(a.norm, [...(addedByNorm.get(a.norm) ?? []), a]);
  const movedAdded = new Set<number>();
  for (const r of looseRemoved) {
    const candidates = addedByNorm.get(r.norm);
    const match = candidates?.find((a) => !movedAdded.has(a.id));
    if (match) {
      movedAdded.add(match.id);
      raws.push({ kind: "moved", old: r, neu: match, sim: 1, order: match.id });
    } else {
      raws.push({ kind: "removed", old: r, order: nearestOrder(r, ua, ub) });
    }
  }
  for (const a of looseAdded) if (!movedAdded.has(a.id)) raws.push({ kind: "added", neu: a, order: a.id });

  raws.sort((x, y) => x.order - y.order);
  const changes = raws.map((r, i) => buildChange(r.kind, r.old, r.neu, r.sim, i));

  const totalChars = Math.max(
    1,
    ua.reduce((s, u) => s + u.text.length, 0),
    ub.reduce((s, u) => s + u.text.length, 0),
  );
  const stats: CompareStats = {
    added: changes.filter((c) => c.kind === "added").length,
    removed: changes.filter((c) => c.kind === "removed").length,
    modified: changes.filter((c) => c.kind === "modified").length,
    moved: changes.filter((c) => c.kind === "moved").length,
    critical: changes.filter((c) => c.severity === "critical").length,
    watch: changes.filter((c) => c.severity === "watch").length,
    info: changes.filter((c) => c.severity === "info").length,
    unchanged: unchangedUnits,
    similarity: Math.min(1, unchangedChars / totalChars),
  };
  return { changes, stats };
}

/** Titre de section sans sa numérotation : « Article 11 – Droit applicable » → « droit applicable ». */
export function sectionKey(title: string): string {
  return normalize(title)
    .replace(/^(?:article|art\.|section|clause|chapitre|titre|partie|annexe)\s*[\divxlc]+(?:\.\d+)*\s*/, "")
    .replace(/^\d+(?:\.\d+)*[.)]?\s*/, "")
    .replace(/^[-–—:.)\s]+/, "")
    .trim();
}

/** Position approximative d'un paragraphe supprimé dans la nouvelle version. */
function nearestOrder(r: Unit, ua: Unit[], ub: Unit[]): number {
  for (let k = r.id - 1; k >= 0; k--) {
    const idx = ub.findIndex((u) => u.norm === ua[k].norm);
    if (idx >= 0) return idx + 0.5;
  }
  return -0.5;
}

function signature(values: { raw: string }[]): string {
  return values
    .map((v) => normalize(v.raw).replace(/\s/g, ""))
    .sort()
    .join("|");
}

function list(values: { raw: string }[]): string {
  return values.length ? [...new Set(values.map((v) => v.raw))].join(", ") : "non précisé";
}

export function buildChange(kind: ChangeKind, old: Unit | undefined, neu: Unit | undefined, sim: number | undefined, index: number): Change {
  const oldText = old?.text ?? "";
  const newText = neu?.text ?? "";
  // Un titre seul ne porte pas de clause : il reste informatif.
  const findings = kind === "moved" || old?.heading || neu?.heading ? [] : classify(kind, oldText, newText);
  let numeric = false;

  if (kind === "moved") {
    findings.push({ category: "other", label: "Passage déplacé", severity: "info", explanation: "Le texte est identique mais se trouve à un autre endroit du document." });
  }
  if (!findings.length) {
    const heading = old?.heading || neu?.heading;
    if (kind === "modified") {
      const s = sim ?? similarity(normalize(oldText), normalize(newText));
      if (s >= 0.8 || heading)
        findings.push({ category: "editorial", label: heading ? "Titre modifié" : "Modification rédactionnelle", severity: "info", explanation: "La formulation change légèrement, sans élément financier ou contractuel détecté. Relisez tout de même les deux versions." });
      else
        findings.push({ category: "editorial", label: "Reformulation", severity: s < 0.55 ? "watch" : "info", explanation: "Le passage a été reformulé de façon notable. Aucun mot-clé sensible n'a été détecté, mais le sens peut avoir évolué." });
    } else if (kind === "added") {
      findings.push({ category: "other", label: heading ? "Nouveau titre / section" : "Paragraphe ajouté", severity: "info", explanation: "Nouveau texte sans élément sensible détecté automatiquement." });
    } else {
      findings.push({ category: "other", label: heading ? "Titre / section supprimé" : "Paragraphe supprimé", severity: "info", explanation: "Texte retiré sans élément sensible détecté automatiquement." });
    }
  } else {
    numeric = findings.some((f) => /montant|pourcentage|durée|délai|chiffr/i.test(f.label + f.explanation));
  }

  findings.sort((a, b) => RANK[b.severity] - RANK[a.severity]);
  const severity = findings[0].severity;
  const hasCategory = findings.some((f) => f.category !== "editorial" && f.category !== "other");
  const confidence: Confidence = numeric ? "élevée" : hasCategory || kind === "moved" ? "moyenne" : "faible";

  return {
    id: `c${index}`,
    kind,
    severity,
    confidence,
    oldText: old ? oldText : undefined,
    newText: neu ? newText : undefined,
    oldRef: refOf(old),
    newRef: refOf(neu),
    title: findings[0].label,
    findings: dedupe(findings),
    similarity: sim,
  };
}

function dedupe(f: Finding[]): Finding[] {
  const seen = new Set<string>();
  return f.filter((x) => (seen.has(x.label) ? false : (seen.add(x.label), true)));
}

const VERB: Record<ChangeKind, string> = { added: "ajouté", removed: "supprimé", modified: "modifié", moved: "déplacé" };

/** Cœur de l'analyse : détecte la nature et l'importance d'un changement. */
export function classify(kind: ChangeKind, oldText: string, newText: string): Finding[] {
  const on = normalize(oldText);
  const nn = normalize(newText);
  const catsOld = new Set(detectCategories(on));
  const catsNew = new Set(detectCategories(nn));
  const has = (c: CategoryKey) => catsOld.has(c) || catsNew.has(c);
  const appears = (re: RegExp) => re.test(nn) && !re.test(on);
  const out: Finding[] = [];
  const add = (category: Finding["category"], label: string, severity: Severity, explanation: string) =>
    out.push({ category, label, severity, explanation });

  // --- Montants ---
  const mo = extractMoney(oldText);
  const mn = extractMoney(newText);
  if (kind === "modified" && signature(mo) !== signature(mn) && (mo.length || mn.length)) {
    const maxO = Math.max(0, ...mo.map((m) => m.amount));
    const maxN = Math.max(0, ...mn.map((m) => m.amount));
    const trend = maxN > maxO ? " Le montant le plus élevé semble augmenter." : maxN < maxO ? " Le montant le plus élevé semble baisser." : "";
    add(has("penalty") ? "penalty" : "price", has("penalty") ? "Pénalité / frais modifiés" : "Changement de prix", "critical",
      `Montant(s) avant : ${list(mo)} — après : ${list(mn)}.${trend} Vérifiez à quoi s'applique chaque montant.`);
  } else if (kind === "added" && mn.length) {
    add(has("penalty") ? "penalty" : "price", has("penalty") ? "Nouvelle pénalité / nouveaux frais" : "Nouveau montant", "critical",
      `Le nouveau texte mentionne : ${list(mn)}. Il peut s'agir d'un nouveau coût.`);
  } else if (kind === "removed" && mo.length) {
    add("price", "Montant retiré", "watch", `Le passage supprimé mentionnait : ${list(mo)}. Vérifiez si ce montant a été déplacé ou remplacé.`);
  }

  // --- Pourcentages ---
  const po = extractPercents(oldText);
  const pn = extractPercents(newText);
  if (kind === "modified" && signature(po) !== signature(pn) && (po.length || pn.length)) {
    const sensitive = has("price") || has("penalty") || has("payment");
    add(sensitive ? "price" : "other", "Pourcentage modifié", sensitive ? "critical" : "watch",
      `Pourcentage(s) avant : ${list(po)} — après : ${list(pn)}.`);
  }

  // --- Dates ---
  const dto = extractDates(oldText);
  const dtn = extractDates(newText);
  if (kind === "modified" && dto.join("|") !== dtn.join("|") && (dto.length || dtn.length)) {
    const sensitive = has("renewal") || has("duration") || has("termination") || has("payment");
    add("other", "Date modifiée", sensitive ? "watch" : "info", `Date(s) avant : ${dto.join(", ") || "aucune"} — après : ${dtn.join(", ") || "aucune"}.`);
  }

  // --- Durées / délais ---
  const dOld = extractDurations(oldText);
  const dNew = extractDurations(newText);
  if (kind === "modified" && signature(dOld) !== signature(dNew) && (dOld.length || dNew.length)) {
    const detail = `Durée(s) avant : ${list(dOld)} — après : ${list(dNew)}.`;
    if (has("duration") || has("renewal")) add("duration", "Durée d'engagement modifiée", "critical", `${detail} Cela peut changer la date à laquelle vous pouvez partir sans frais.`);
    else if (has("termination")) add("termination", "Délai de résiliation / préavis modifié", "critical", `${detail} Le délai pour résilier semble avoir changé.`);
    else if (has("refund")) add("refund", "Délai de remboursement modifié", "watch", `${detail} Le délai pour demander ou recevoir un remboursement semble avoir changé.`);
    else if (has("warranty")) add("warranty", "Durée de garantie modifiée", "watch", detail);
    else if (has("payment")) add("payment", "Délai de paiement modifié", "watch", detail);
    else add("other", "Délai chiffré modifié", "watch", detail);
  } else if (kind === "added" && dNew.length && (catsNew.has("duration") || catsNew.has("renewal"))) {
    add("duration", "Nouvelle durée d'engagement", "critical", `Nouvelle durée mentionnée : ${list(dNew)}.`);
  }

  // --- Renouvellement ---
  const renewalRe = CATEGORIES.renewal.re;
  if (renewalRe.test(nn) && !renewalRe.test(on)) {
    add("renewal", "Renouvellement automatique introduit", "critical", "Le nouveau texte semble prévoir une reconduction ou un renouvellement. Notez la date limite pour résilier avant l'échéance.");
  } else if (renewalRe.test(on) && !renewalRe.test(nn)) {
    add("renewal", "Mention du renouvellement supprimée", "watch", "La clause de renouvellement a été retirée ou déplacée : vérifiez la nouvelle règle applicable.");
  } else if (renewalRe.test(on) && kind === "modified") {
    add("renewal", "Clause de renouvellement modifiée", "watch", "Les modalités de renouvellement ont changé de formulation.");
  }

  // --- Résiliation ---
  if (has("termination")) {
    const sev: Severity = kind === "removed" ? "critical" : "watch";
    add("termination", `Conditions de résiliation : passage ${VERB[kind]}`, sev,
      kind === "removed" ? "Un passage sur la résiliation a disparu : vérifiez que vos possibilités de résilier n'ont pas été réduites." : "Les conditions pour mettre fin au contrat semblent concernées. Vérifiez délais, forme (lettre, en ligne) et frais.");
  }

  // --- Remboursement ---
  const noRefund = RISK_PATTERNS[0].re;
  if (appears(noRefund)) add("refund", "Remboursement exclu ou limité", "critical", "Le nouveau texte semble exclure ou restreindre les remboursements.");
  else if (has("refund")) add("refund", `Conditions de remboursement : passage ${VERB[kind]}`, kind === "removed" ? "critical" : "watch", "Les règles de remboursement ou de rétractation semblent concernées.");

  // --- Responsabilité ---
  const exclusion = RISK_PATTERNS[3].re;
  if (appears(exclusion)) add("liability", "Responsabilité du fournisseur limitée", "critical", "Une exclusion ou un plafond de responsabilité semble apparaître.");
  else if (has("liability")) add("liability", `Responsabilité : passage ${VERB[kind]}`, "watch", "La répartition des responsabilités semble concernée.");

  // --- Pénalités ---
  if (catsNew.has("penalty") && (kind === "added" || !catsOld.has("penalty"))) add("penalty", "Pénalité ajoutée", "critical", "Une pénalité, majoration ou des frais semblent ajoutés.");
  else if (catsNew.has("penalty") && kind === "modified") add("penalty", "Pénalité modifiée", "watch", "Une clause de pénalité a changé de formulation.");
  else if (catsOld.has("penalty") && !catsNew.has("penalty")) add("penalty", "Pénalité retirée", "info", "Une mention de pénalité a disparu (souvent favorable, à confirmer).");

  // --- Garanties ---
  if (appears(/\b(sans garantie|aucune garantie|ne garantit (pas|aucun\w*)|n'offre aucune garantie|without (any )?warrant\w*|as is)\b/)) {
    add("warranty", "Garantie retirée ou réduite", "critical", "Le nouveau texte semble supprimer ou réduire une garantie (« sans garantie », « ne garantit pas »…).");
  } else if (has("warranty")) {
    if (kind === "removed" || (catsOld.has("warranty") && !catsNew.has("warranty"))) add("warranty", "Garantie supprimée ou réduite", "critical", "Un passage sur une garantie a disparu ou ne mentionne plus la garantie.");
    else add("warranty", `Garantie : passage ${VERB[kind]}`, "watch", "Les garanties offertes semblent concernées.");
  }

  // --- Modification unilatérale ---
  if (appears(CATEGORIES.unilateral.re)) add("unilateral", "Droit de modification unilatérale", "critical", "Le fournisseur semble se donner le droit de changer le contrat ou le service sans votre accord.");

  // --- Obligations ---
  const mOld = modality(on);
  const mNew = modality(nn);
  if (kind === "added" && catsNew.has("obligation")) add("obligation", "Nouvelle obligation", "watch", "Le nouveau texte semble vous imposer (ou imposer à l'autre partie) une obligation : identifiez qui est concerné.");
  else if (kind === "modified" && mNew.must > mOld.must && mNew.may <= mOld.may) add("obligation", "Faculté devenue obligation", "watch", "Le texte passe d'une possibilité (« peut ») à une obligation (« doit »), ou ajoute une obligation.");

  // --- Autres catégories sensibles ---
  if (appears(RISK_PATTERNS[7].re)) add("data", "Partage de données avec des tiers", "watch", "Le nouveau texte semble autoriser le partage de vos données avec des partenaires ou des tiers.");
  else if (has("data")) add("data", "Données personnelles", "watch", "Le traitement ou le partage de données personnelles semble concerné.");
  if (has("jurisdiction")) add("jurisdiction", "Règlement des litiges", "watch", "La juridiction compétente, le droit applicable ou un arbitrage semblent concernés.");
  if (has("payment") && !out.some((f) => f.category === "price")) add("payment", "Modalités de paiement", "watch", "Les conditions de paiement ou de facturation semblent concernées.");

  // --- Inversion de sens ---
  if (kind === "modified" && negationScore(on) !== negationScore(nn)) {
    add("other", "Négation ajoutée ou retirée", "watch", "Une négation (« ne… pas », « aucun », « sans »…) a changé : le sens de la phrase peut être inversé.");
  }
  return out;
}
