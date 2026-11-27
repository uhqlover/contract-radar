import Link from "next/link";
import { LogoMark } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-5 px-4 py-24 text-center">
      <LogoMark className="h-16 w-16" />
      <p className="eyebrow">Erreur 404</p>
      <h1 className="font-display text-3xl font-semibold">Rien sur le radar</h1>
      <p className="text-soft">Cette page n&apos;existe pas. Elle a peut-être été déplacée.</p>
      <Link href="/" className="btn btn-primary">Retour à l&apos;accueil</Link>
    </div>
  );
}
