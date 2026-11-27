import assert from "node:assert/strict";
import { test } from "node:test";
import { analyzeDocument } from "../src/lib/analyze";
import { answerQuestion } from "../src/lib/assistant";
import { compareDocuments } from "../src/lib/compare";
import { CRYPTO_ADDRESSES, PAYPAL } from "../src/lib/site";
import { SAMPLE_NEW, SAMPLE_OLD } from "../src/lib/samples";
import { segment } from "../src/lib/text";

const A = SAMPLE_OLD().pages;
const B = SAMPLE_NEW().pages;

test("comparaison : détecte les changements clés de l'exemple", () => {
  const { changes, stats } = compareDocuments(A, B);
  if (process.env.VERBOSE) for (const c of changes) console.log(c.severity.padEnd(8), c.kind.padEnd(8), c.title, "|", c.findings.map((f) => f.label).join(" ; "));
  const titles = changes.flatMap((c) => c.findings.map((f) => f.label)).join(" | ");
  assert.match(titles, /Changement de prix/);
  assert.match(titles, /Renouvellement automatique introduit/);
  assert.match(titles, /Durée d'engagement/);
  assert.match(titles, /Remboursement exclu/);
  assert.match(titles, /Responsabilité du fournisseur limitée/);
  assert.match(titles, /Droit de modification unilatérale/);
  assert.match(titles, /Garantie/);
  assert.match(titles, /Nouvelle obligation/);
  const price = changes.find((c) => c.title === "Changement de prix")!;
  assert.equal(price.severity, "critical");
  assert.match(price.findings[0].explanation, /9,99 €.*12,99 €/);
  assert.ok(stats.critical >= 5, `critiques=${stats.critical}`);
  // Article 1 inchangé ne doit pas apparaître
  assert.ok(!changes.some((c) => c.oldText?.startsWith("Les présentes conditions régissent")));
});

test("comparaison : documents identiques → aucun changement", () => {
  const { changes } = compareDocuments(A, A);
  assert.equal(changes.length, 0);
});

test("comparaison : changement de casse / espaces ignoré", () => {
  const { changes } = compareDocuments(["Le prix est de 10 €.\n\nFin."], ["Le  prix   est de 10 €.\n\nFin."]);
  assert.equal(changes.length, 0);
});

test("segmentation : sections et pages", () => {
  const u = segment(["Article 2 – Prix\nLe prix est 5 €.", "Article 3 – Durée\nUn an."]);
  const p = u.find((x) => x.text === "Le prix est 5 €.")!;
  assert.equal(p.page, 1);
  assert.equal(p.section, "Article 2 – Prix");
});

test("analyse individuelle : champs et info non identifiée", () => {
  const { fields, attention } = analyzeDocument(B);
  const get = (k: string) => fields.find((f) => f.key === k)!;
  assert.match(get("price").value ?? "", /12,99 €/);
  assert.match(get("renewal").value ?? "", /automatique/);
  assert.ok(get("termination").excerpts.length > 0);
  assert.ok(attention.some((a) => a.label === "Modification unilatérale possible"));
  const empty = analyzeDocument(["Ce texte parle de jardinage et de tomates cerises."]);
  assert.ok(empty.fields.every((f) => f.value === null && f.excerpts.length === 0));
});

test("assistant : répond avec citations ou dit qu'il ne sait pas", () => {
  const units = segment(B);
  const r1 = answerQuestion("Est-ce que ce contrat prévoit un renouvellement automatique ?", { units });
  assert.ok(r1.found);
  assert.match(r1.text, /^Oui/);
  assert.ok(r1.citations.some((c) => /tacite reconduction/.test(c.text)));
  const r2 = answerQuestion("Quelle est la couleur du logo ?", { units });
  assert.equal(r2.found, false);
  const { changes } = compareDocuments(A, B);
  const r3 = answerQuestion("Est-ce que le prix a changé ?", { units, changes });
  assert.ok(r3.changes?.some((c) => c.title === "Changement de prix"));
});

test("dons : adresses exactes", () => {
  assert.equal(PAYPAL.url, "https://paypal.me/GuzzeVz");
  assert.deepEqual(
    CRYPTO_ADDRESSES.map((c) => [c.symbol, c.address]),
    [
      ["LTC", "LWHMqCWL56tChfZjpworcq7PqH2vVPuTB5"],
      ["BTC", "bc1qlatpt8qddvjjasmr7eejqucg7yvk8zk3gegmvq"],
      ["SOL", "J8Z4pNmM4qi2v7G7Sy5jq29eKrnsU72FfTv5FhLAVtey"],
    ],
  );
});

test("comparaison : article renuméroté et réécrit → une seule modification", async () => {
  const { readFileSync } = await import("node:fs");
  const a = readFileSync("exemples/contrat-cloudfacture-v2025.txt", "utf8");
  const b = readFileSync("exemples/contrat-cloudfacture-v2026.txt", "utf8");
  const { changes } = compareDocuments([a], [b]);
  if (process.env.VERBOSE) for (const c of changes) console.log(c.severity.padEnd(8), c.kind.padEnd(8), c.title);
  const law = changes.filter((c) => /tribunaux/.test(`${c.oldText ?? ""} ${c.newText ?? ""}`));
  assert.equal(law.length, 1);
  assert.equal(law[0].kind, "modified");
  assert.ok(!changes.some((c) => /Assistance/.test(`${c.oldText ?? ""}${c.newText ?? ""}`)), "renumérotation seule ignorée");
});
