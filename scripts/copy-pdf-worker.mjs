// Copies the pdf.js worker shipped with the installed pdfjs-dist version into /public,
// so the worker always matches the library version (no CDN needed).
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const pkgDir = dirname(require.resolve("pdfjs-dist/package.json"));
const src = join(pkgDir, "build", "pdf.worker.min.mjs");
const destDir = join(process.cwd(), "public");
mkdirSync(destDir, { recursive: true });
copyFileSync(src, join(destDir, "pdf.worker.min.mjs"));
console.log("[copy-pdf-worker] public/pdf.worker.min.mjs updated");
