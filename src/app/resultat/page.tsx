import type { Metadata } from "next";
import { ResultView } from "@/components/ResultView";

export const metadata: Metadata = { title: "Résultat d'analyse", robots: { index: false } };

export default function ResultatPage() {
  return <ResultView />;
}
