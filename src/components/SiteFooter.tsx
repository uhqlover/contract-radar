import { AppLink as Link } from "./AppLink";
import { NAV } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-32 border-t border-line text-xs text-mute">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <p className="max-w-2xl leading-relaxed">
          Résultats automatiques et indicatifs. Contract Radar ne fournit pas de conseil juridique et ne remplace pas un professionnel du
          droit. Vos documents restent dans votre navigateur.
        </p>
        <nav aria-label="Pied de page" className="mt-6 border-t border-line pt-6">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link className="text-soft hover:text-text" href={n.href}>
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link className="text-soft hover:text-text" href="/confidentialite">Confidentialité</Link>
            </li>
          </ul>
        </nav>
        <p className="mt-6">Projet personnel à but non lucratif. Gratuit, sans inscription.</p>
      </div>
    </footer>
  );
}
