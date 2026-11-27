"use client";

import { Menu, X } from "lucide-react";
import { AppLink as Link } from "./AppLink";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV } from "@/lib/site";
import { Logo } from "./Logo";

export function SiteHeader() {
  const path = usePathname();
  const [openFor, setOpenFor] = useState<string | null>(null);
  const open = openFor === path; // se ferme automatiquement au changement de page
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <header className="site-header sticky top-0 z-40">
      <div className="mx-auto flex h-12 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="CONTRACT RADAR — accueil" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Navigation principale" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.slice(1).map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={`px-2.5 py-2 text-[0.8rem] transition-colors ${isActive(n.href) ? "text-text" : "text-soft hover:text-text"}`}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <button
          type="button"
          className="-mr-2 p-2 text-soft hover:text-text lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          onClick={() => setOpenFor(open ? null : path)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Navigation mobile" className="bg-black lg:hidden">
          <ul className="mx-auto max-w-5xl px-4 pb-6 pt-2 sm:px-6">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={() => setOpenFor(null)}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={`block border-b border-line py-3 text-lg font-semibold ${isActive(n.href) ? "text-text" : "text-soft hover:text-text"}`}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
