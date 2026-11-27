export type SourceKind = "pdf" | "docx" | "txt" | "image" | "paste";

/** Texte extrait d'un document, page par page quand c'est possible. */
export interface ExtractedDoc {
  name: string;
  kind: SourceKind;
  size: number;
  /** Une entrée par page pour les PDF, une seule entrée sinon. */
  pages: string[];
  warnings: string[];
  /** Vrai si le texte vient d'un OCR (fiabilité moindre). */
  ocr: boolean;
}

/** Unité de texte comparée/analysée : un paragraphe ou une phrase. */
export interface Unit {
  id: number;
  text: string;
  /** Texte normalisé (minuscules, sans accents, espaces réduits). */
  norm: string;
  page?: number;
  section?: string;
  heading?: boolean;
}

export type Severity = "critical" | "watch" | "info";
export type ChangeKind = "added" | "removed" | "modified" | "moved";
export type Confidence = "élevée" | "moyenne" | "faible";

export type CategoryKey =
  | "price"
  | "duration"
  | "renewal"
  | "termination"
  | "refund"
  | "liability"
  | "obligation"
  | "penalty"
  | "warranty"
  | "unilateral"
  | "data"
  | "jurisdiction"
  | "payment";

export interface Ref {
  page?: number;
  section?: string;
}

export interface Finding {
  category: CategoryKey | "editorial" | "other";
  label: string;
  severity: Severity;
  explanation: string;
}

export interface Change {
  id: string;
  kind: ChangeKind;
  severity: Severity;
  confidence: Confidence;
  oldText?: string;
  newText?: string;
  oldRef?: Ref;
  newRef?: Ref;
  /** Libellé du type principal (ex. « Changement de prix »). */
  title: string;
  findings: Finding[];
  /** Similarité 0..1 entre ancienne et nouvelle formulation (modifications). */
  similarity?: number;
}

export interface CompareStats {
  added: number;
  removed: number;
  modified: number;
  moved: number;
  critical: number;
  watch: number;
  info: number;
  unchanged: number;
  similarity: number;
}

export interface Excerpt {
  text: string;
  ref: Ref;
}

export interface SummaryField {
  key: string;
  label: string;
  /** Valeur synthétique extraite, ou null si non identifiée. */
  value: string | null;
  excerpts: Excerpt[];
}

export interface AttentionPoint {
  label: string;
  explanation: string;
  excerpt: Excerpt;
  severity: Severity;
}

export interface StoredDoc {
  name: string;
  kind: SourceKind;
  size: number;
  pages: string[];
  ocr: boolean;
}

export interface CompareRecord {
  id: string;
  type: "compare";
  createdAt: number;
  name: string;
  docA: StoredDoc;
  docB: StoredDoc;
  stats: CompareStats;
  changes: Change[];
  watchId?: string;
}

export interface SingleRecord {
  id: string;
  type: "single";
  createdAt: number;
  name: string;
  doc: StoredDoc;
  fields: SummaryField[];
  attention: AttentionPoint[];
  stats: { units: number; identified: number; attention: number; critical: number };
}

export type AnalysisRecord = CompareRecord | SingleRecord;

export interface WatchEntry {
  id: string;
  label: string;
  url: string;
  note: string;
  intervalDays: number;
  createdAt: number;
  /** Dernière vérification MANUELLE faite par l'utilisateur. */
  lastCheckedAt?: number;
  reference?: StoredDoc & { savedAt: number };
  history: { analysisId: string; date: number; critical: number; total: number }[];
}
