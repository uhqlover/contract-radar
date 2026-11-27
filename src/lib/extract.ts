"use client";

import type { ExtractedDoc, SourceKind } from "./types";

export const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 Mo
export const MAX_PDF_PAGES = 300;
export const ACCEPT = ".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp,application/pdf,text/plain,image/png,image/jpeg,image/webp,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export class ExtractError extends Error {}

function startsWith(bytes: Uint8Array, sig: number[]): boolean {
  return sig.every((b, i) => bytes[i] === b);
}

/**
 * Valide un fichier en se fiant à son CONTENU (signature binaire), pas seulement
 * à son extension. Rejette tout ce qui n'est pas PDF, DOCX, TXT ou image.
 */
export async function detectKind(file: File): Promise<SourceKind> {
  if (file.size === 0) throw new ExtractError("Le fichier est vide.");
  if (file.size > MAX_FILE_SIZE) throw new ExtractError(`Fichier trop volumineux (${(file.size / 1048576).toFixed(1)} Mo). Limite : 25 Mo.`);
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const ext = file.name.toLowerCase().split(".").pop() ?? "";

  if (startsWith(head, [0x25, 0x50, 0x44, 0x46])) return "pdf"; // %PDF
  if (startsWith(head, [0x50, 0x4b, 0x03, 0x04])) {
    if (ext === "docx") return "docx";
    throw new ExtractError("Archive ZIP non reconnue. Seuls les fichiers .docx (Word récent) sont acceptés.");
  }
  if (startsWith(head, [0xd0, 0xcf, 0x11, 0xe0])) throw new ExtractError("Ancien format Word (.doc) non pris en charge. Enregistrez le document en .docx ou en PDF.");
  if (startsWith(head, [0x89, 0x50, 0x4e, 0x47]) || startsWith(head, [0xff, 0xd8, 0xff]) || (startsWith(head, [0x52, 0x49, 0x46, 0x46]) && head[8] === 0x57 && head[9] === 0x45)) return "image";
  if (["txt", "md", "text"].includes(ext) || file.type.startsWith("text/")) {
    if (file.size > 5 * 1024 * 1024) throw new ExtractError("Fichier texte trop volumineux (limite : 5 Mo).");
    return "txt";
  }
  throw new ExtractError("Format non pris en charge. Formats acceptés : PDF, DOCX, TXT, PNG, JPG, WEBP.");
}

export interface ExtractProgress {
  (message: string, ratio?: number): void;
}

export async function extractFile(file: File, onProgress?: ExtractProgress): Promise<ExtractedDoc> {
  const kind = await detectKind(file);
  const base = { name: file.name, kind, size: file.size, warnings: [] as string[], ocr: false };
  let pages: string[];
  let ocr = false;
  switch (kind) {
    case "pdf":
      ({ pages, ocr } = await extractPdf(file, base.warnings, onProgress));
      break;
    case "docx":
      pages = [await extractDocx(file, base.warnings)];
      break;
    case "image":
      onProgress?.("Reconnaissance de texte (OCR)…", 0);
      pages = [await ocrImage(file, onProgress)];
      ocr = true;
      base.warnings.push("Texte obtenu par OCR : des erreurs de lecture sont possibles. Vérifiez les chiffres importants sur l'original.");
      break;
    default:
      pages = [await extractTxt(file)];
  }
  const total = pages.join("").replace(/\s/g, "").length;
  if (total < 20) throw new ExtractError("Aucun texte exploitable n'a été trouvé dans ce document.");
  return { ...base, pages, ocr };
}

export function fromPastedText(text: string, name = "Texte collé"): ExtractedDoc {
  const t = text.replace(/\u0000/g, "");
  if (t.trim().length < 20) throw new ExtractError("Le texte collé est trop court pour être analysé.");
  if (t.length > 3_000_000) throw new ExtractError("Texte trop long (limite : 3 millions de caractères).");
  return { name, kind: "paste", size: t.length, pages: [t], warnings: [], ocr: false };
}

async function extractTxt(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  let nulls = 0;
  for (let i = 0; i < Math.min(buf.length, 8000); i++) if (buf[i] === 0) nulls++;
  if (nulls > 10) throw new ExtractError("Ce fichier ne semble pas être un fichier texte valide.");
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder("windows-1252").decode(buf);
  }
}

async function extractDocx(file: File, warnings: string[]): Promise<string> {
  const mod = await import("mammoth/mammoth.browser.min.js");
  const mammoth = ((mod as unknown as { default?: typeof mod }).default ?? mod) as typeof mod;
  try {
    const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    if (res.messages?.some((m: { type: string }) => m.type === "error")) warnings.push("Certaines parties du document Word n'ont pas pu être lues.");
    return res.value as string;
  } catch {
    throw new ExtractError("Impossible de lire ce fichier Word. Il est peut-être corrompu ou protégé.");
  }
}

type PdfTextItem = { str: string; hasEOL?: boolean; transform: number[]; height?: number };

async function extractPdf(file: File, warnings: string[], onProgress?: ExtractProgress): Promise<{ pages: string[]; ocr: boolean }> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  // pdf.js >= 4.2.67 n'évalue plus de code issu du PDF (correctif CVE-2024-4367).
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    enableXfa: false,
    disableAutoFetch: true,
  });
  let doc;
  try {
    doc = await task.promise;
  } catch (e) {
    const msg = e instanceof Error && /password/i.test(e.name + e.message) ? "Ce PDF est protégé par un mot de passe. Déverrouillez-le avant de l'importer." : "Impossible de lire ce PDF. Il est peut-être corrompu.";
    throw new ExtractError(msg);
  }
  const n = Math.min(doc.numPages, MAX_PDF_PAGES);
  if (doc.numPages > MAX_PDF_PAGES) warnings.push(`Seules les ${MAX_PDF_PAGES} premières pages ont été lues.`);
  const pages: string[] = [];
  for (let p = 1; p <= n; p++) {
    onProgress?.(`Lecture de la page ${p}/${n}…`, p / n);
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    let out = "";
    let lastY: number | null = null;
    let lastH = 10;
    for (const raw of content.items) {
      const it = raw as PdfTextItem;
      if (typeof it.str !== "string") continue;
      const y = it.transform[5];
      const h = Math.abs(it.transform[3]) || it.height || lastH;
      if (lastY !== null && Math.abs(y - lastY) > 1) {
        const gap = Math.abs(lastY - y);
        out += gap > Math.max(h, lastH) * 1.7 ? "\n\n" : out.endsWith("\n") ? "" : "\n";
      }
      out += it.str;
      if (it.hasEOL) out += "\n";
      lastY = y;
      lastH = h;
    }
    pages.push(out);
    page.cleanup();
  }

  let ocr = false;
  const chars = pages.join("").replace(/\s/g, "").length;
  if (chars < 40 * n) {
    // PDF scanné (pages images) : OCR local des pages, limité pour rester raisonnable.
    const maxOcr = Math.min(n, 30);
    if (n > maxOcr) warnings.push(`PDF scanné : seules les ${maxOcr} premières pages ont été passées à l'OCR.`);
    warnings.push("PDF scanné : texte obtenu par OCR, des erreurs de lecture sont possibles. Vérifiez les chiffres sur l'original.");
    const worker = await createOcrWorker(onProgress);
    try {
      for (let p = 1; p <= maxOcr; p++) {
        onProgress?.(`OCR de la page ${p}/${maxOcr}…`, p / maxOcr);
        const page = await doc.getPage(p);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        const { data } = await worker.recognize(canvas);
        pages[p - 1] = data.text;
        page.cleanup();
        canvas.width = canvas.height = 0;
      }
      ocr = true;
    } finally {
      await worker.terminate();
    }
  }
  await task.destroy();
  return { pages, ocr };
}

async function createOcrWorker(onProgress?: ExtractProgress) {
  const { createWorker } = await import("tesseract.js");
  return createWorker(["fra", "eng"], 1, {
    logger: (m: { status: string; progress: number }) => {
      if (m.status !== "recognizing text") onProgress?.("Chargement du moteur OCR (première utilisation : ~15 Mo)…", m.progress);
    },
  });
}

async function ocrImage(file: File, onProgress?: ExtractProgress): Promise<string> {
  const worker = await createOcrWorker(onProgress);
  try {
    onProgress?.("Reconnaissance de texte (OCR)…", 0.5);
    const { data } = await worker.recognize(file);
    return data.text;
  } catch {
    throw new ExtractError("La reconnaissance de texte a échoué sur cette image.");
  } finally {
    await worker.terminate();
  }
}
