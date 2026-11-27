"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { ADS } from "@/lib/site";

/**
 * Emplacement publicitaire (Google AdSense) — règles du projet :
 *  1. N'affiche RIEN tant que NEXT_PUBLIC_ADSENSE_CLIENT / _SLOT ne sont pas configurés.
 *  2. Ne charge le script publicitaire qu'après consentement explicite du visiteur.
 *  3. N'est placé QUE sur des pages sans document (accueil, à propos, soutenir) :
 *     un script tiers ne doit jamais tourner sur une page qui affiche vos contrats.
 */
const KEY = "cr-ads-consent";
const EVT = "cr-ads-consent-change";

function readConsent(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
}
export function setAdConsent(v: "yes" | "no" | null) {
  try {
    if (v) localStorage.setItem(KEY, v);
    else localStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new Event(EVT));
}
export function useAdConsent() {
  return useSyncExternalStore(subscribe, readConsent, () => "ssr");
}

let scriptLoaded = false;
/** Vrai si le script publicitaire a été chargé dans cet onglet. */
export const isAdsScriptLoaded = () => scriptLoaded;
function loadAdsScript() {
  if (scriptLoaded) return;
  scriptLoaded = true;
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADS.client)}`;
  s.crossOrigin = "anonymous";
  document.head.appendChild(s);
}

export function AdSlot({ className = "" }: { className?: string }) {
  const consent = useAdConsent();
  const ref = useRef<HTMLModElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (!ADS.enabled || consent !== "yes" || pushed.current || !ref.current) return;
    loadAdsScript();
    try {
      const w = window as unknown as { adsbygoogle: unknown[] };
      (w.adsbygoogle = w.adsbygoogle || []).push({});
      pushed.current = true;
    } catch {}
  }, [consent]);

  if (!ADS.enabled || consent === "ssr" || consent === "no") return null;

  return (
    <aside aria-label="Publicité" className={`mx-auto max-w-5xl px-4 sm:px-6 ${className}`}>
      <div className="rounded-xl bg-ink-700/60 p-3">
        <p className="mb-2 text-xs text-mute">Publicité — finance l&apos;hébergement, n&apos;a accès à aucun document</p>
        {consent === "yes" ? (
          <ins
            ref={ref}
            className="adsbygoogle block min-h-[90px]"
            data-ad-client={ADS.client}
            data-ad-slot={ADS.slot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-soft">
              Accepter l&apos;affichage de publicités (Google AdSense, cookies tiers) sur les pages d&apos;information du site ? Les pages d&apos;analyse n&apos;en contiennent jamais.
            </p>
            <div className="flex shrink-0 gap-2">
              <button className="btn btn-ghost !py-1.5 text-sm" onClick={() => setAdConsent("no")}>Refuser</button>
              <button className="btn btn-ghost !py-1.5 text-sm" onClick={() => setAdConsent("yes")}>Accepter</button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
