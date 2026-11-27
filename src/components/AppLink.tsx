"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { isAdsScriptLoaded } from "./AdSlot";

/**
 * Lien interne. Si un script publicitaire a été chargé dans l'onglet, la navigation
 * se fait par rechargement complet : le script tiers ne survit donc jamais
 * jusqu'aux pages qui affichent vos documents.
 */
export function AppLink({ href, onClick, ...rest }: ComponentProps<typeof Link> & { href: string }) {
  return (
    <Link
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented && isAdsScriptLoaded()) {
          e.preventDefault();
          window.location.assign(href);
        }
      }}
      {...rest}
    />
  );
}
