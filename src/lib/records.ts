import { analyzeDocument } from "./analyze";
import { compareDocuments } from "./compare";
import type { CompareRecord, ExtractedDoc, SingleRecord, StoredDoc } from "./types";

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const toStored = (d: ExtractedDoc | StoredDoc): StoredDoc => ({ name: d.name, kind: d.kind, size: d.size, pages: d.pages, ocr: d.ocr });

export function buildCompareRecord(a: ExtractedDoc | StoredDoc, b: ExtractedDoc | StoredDoc, watchId?: string): CompareRecord {
  const { changes, stats } = compareDocuments(a.pages, b.pages);
  return {
    id: uid(),
    type: "compare",
    createdAt: Date.now(),
    name: `${a.name} → ${b.name}`,
    docA: toStored(a),
    docB: toStored(b),
    stats,
    changes,
    watchId,
  };
}

export function buildSingleRecord(d: ExtractedDoc | StoredDoc): SingleRecord {
  const { fields, attention, units } = analyzeDocument(d.pages);
  return {
    id: uid(),
    type: "single",
    createdAt: Date.now(),
    name: d.name,
    doc: toStored(d),
    fields,
    attention,
    stats: {
      units,
      identified: fields.filter((f) => f.value).length,
      attention: attention.length,
      critical: attention.filter((a) => a.severity === "critical").length,
    },
  };
}

/** Laisse le navigateur afficher l'indicateur de chargement avant un calcul lourd. */
export const nextFrame = () => new Promise<void>((r) => setTimeout(r, 30));
