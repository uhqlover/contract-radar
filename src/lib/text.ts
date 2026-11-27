import type { Ref, Unit } from "./types";

/** Minuscules, sans accents, apostrophes/guillemets unifiés, espaces réduits. */
export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[  \t]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Nettoie un texte brut extrait (césures, espaces, lignes vides multiples). */
export function cleanText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/­/g, "")
    .replace(/[  ]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/(\p{L})-\n(\p{Ll})/gu, "$1$2")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const HEADING_RE =
  /^(?:(?:article|art\.|section|chapitre|titre|clause|annexe|partie|appendix|schedule)\s+[\dIVXLC]+[\w.-]*|\d{1,2}(?:\.\d{1,2}){0,3}[.)]?\s+\p{Lu}[^.!?]{2,100}$|[IVXLC]{1,6}[.)-]\s+\p{Lu}[^.!?]{2,100}$)/iu;

export function isHeading(line: string): boolean {
  const t = line.trim();
  if (t.length < 3 || t.length > 120) return false;
  if (HEADING_RE.test(t)) return true;
  // Ligne courte entièrement en majuscules (titres de section).
  const letters = t.replace(/[^\p{L}]/gu, "");
  return letters.length >= 4 && t.length <= 90 && letters === letters.toUpperCase() && !/[.;,]$/.test(t);
}

/** Découpe un texte en phrases sans casser les abréviations et nombres courants. */
export function splitSentences(text: string): string[] {
  const protectedText = text
    .replace(/\b(art|cf|ex|etc|n°|no|p|al|min|max|env|mme|mr|m|dr|inc|ltd|sas|sarl|s\.a|vs|i\.e|e\.g)\./gi, (m) => m.replace(/\./g, "§DOT§"))
    .replace(/(\d)\.(\d)/g, "$1§DOT§$2");
  const parts = protectedText.split(/(?<=[.!?;])\s+(?=[\p{Lu}\d«"(])/u);
  return parts.map((p) => p.replace(/§DOT§/g, ".").trim()).filter(Boolean);
}

const MAX_UNIT = 420;

/**
 * Transforme des pages de texte en unités (paragraphes, ou phrases pour les
 * longs paragraphes), avec page et section de rattachement.
 */
export function segment(pages: string[]): Unit[] {
  const units: Unit[] = [];
  let section: string | undefined;
  let id = 0;
  const push = (text: string, page: number | undefined, heading = false) => {
    const t = text.replace(/\s+/g, " ").trim();
    if (!t || !/[\p{L}\d]/u.test(t)) return;
    units.push({ id: id++, text: t, norm: normalize(t), page, section, heading });
  };

  pages.forEach((pageText, pi) => {
    const page = pages.length > 1 ? pi + 1 : undefined;
    const paragraphs = cleanText(pageText).split(/\n\s*\n/);
    for (const para of paragraphs) {
      // Dans un paragraphe, une ligne-titre ouvre une nouvelle section.
      const lines = para.split("\n");
      let buffer: string[] = [];
      const flush = () => {
        if (!buffer.length) return;
        const joined = buffer.join(" ");
        buffer = [];
        if (joined.length <= MAX_UNIT) push(joined, page);
        else {
          // Regroupe les phrases en morceaux de taille raisonnable.
          let chunk = "";
          for (const s of splitSentences(joined)) {
            if (chunk && (chunk + " " + s).length > MAX_UNIT) {
              push(chunk, page);
              chunk = s;
            } else chunk = chunk ? chunk + " " + s : s;
          }
          push(chunk, page);
        }
      };
      for (const line of lines) {
        if (isHeading(line)) {
          flush();
          section = line.trim().replace(/\s+/g, " ").slice(0, 100);
          push(line, page, true);
        } else if (/^\s*(?:[-•▪●◦*]|\(?[a-z0-9]{1,2}\))\s+/i.test(line) && buffer.length) {
          // Puce : nouvelle unité pour garder les listes lisibles.
          flush();
          buffer.push(line);
        } else buffer.push(line);
      }
      flush();
    }
  });
  return units;
}

export function refOf(u?: Unit): Ref | undefined {
  if (!u) return undefined;
  return { page: u.page, section: u.heading ? undefined : u.section };
}

export function formatRef(ref?: Ref): string {
  if (!ref) return "Référence non disponible";
  const parts: string[] = [];
  if (ref.page) parts.push(`Page ${ref.page}`);
  if (ref.section) parts.push(ref.section);
  return parts.length ? parts.join(" · ") : "Référence non disponible";
}

const STOP = new Set(
  "le la les un une des du de d l et ou a au aux en dans par pour sur avec sans ce cet cette ces son sa ses leur leurs que qui quoi dont est sont sera seront etre ne pas plus se s y il elle ils elles nous vous on the of and or to in for by on with is are be this that as at an it".split(" "),
);

export function tokens(norm: string): string[] {
  return norm.split(/[^a-z0-9€$%]+/).filter((w) => w && !STOP.has(w));
}

/** Similarité de Dice sur les mots significatifs (0..1). */
export function similarity(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.length && !tb.length) return 1;
  if (!ta.length || !tb.length) return 0;
  const count = new Map<string, number>();
  for (const w of ta) count.set(w, (count.get(w) ?? 0) + 1);
  let inter = 0;
  for (const w of tb) {
    const c = count.get(w) ?? 0;
    if (c > 0) {
      inter++;
      count.set(w, c - 1);
    }
  }
  return (2 * inter) / (ta.length + tb.length);
}

export function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
}
