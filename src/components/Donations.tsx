"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { CRYPTO_ADDRESSES, PAYPAL } from "@/lib/site";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Repli pour les navigateurs sans API presse-papiers.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function PayPalButton() {
  return (
    <a href={PAYPAL.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary !px-6 !py-3 text-base">
      Faire un don avec PayPal <ExternalLink size={16} />
    </a>
  );
}

function CryptoCard({ c }: { c: (typeof CRYPTO_ADDRESSES)[number] }) {
  const [qr, setQr] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "ok" | "fail">("idle");

  useEffect(() => {
    // QR code généré localement, contenant exactement l'adresse affichée.
    QRCode.toDataURL(c.address, { margin: 1, width: 360, errorCorrectionLevel: "M", color: { dark: "#04070d", light: "#ffffff" } })
      .then(setQr)
      .catch(() => setQr(null));
  }, [c.address]);

  async function copy() {
    const ok = await copyText(c.address);
    setStatus(ok ? "ok" : "fail");
    setTimeout(() => setStatus("idle"), 2500);
  }

  return (
    <article className="card card-hover flex flex-col p-5" aria-labelledby={`c-${c.symbol}`}>
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line font-mono text-xs font-semibold" style={{ color: c.color, background: `${c.color}14` }}>
          {c.symbol}
        </span>
        <div>
          <h3 id={`c-${c.symbol}`} className="font-display text-lg font-semibold">{c.name} ({c.symbol})</h3>
          <p className="text-xs text-mute">{c.network}</p>
        </div>
      </div>
      <div className="mx-auto mt-5 w-44 rounded-xl bg-white p-2">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={`QR code de l'adresse ${c.name}`} width={176} height={176} className="h-auto w-full" />
        ) : (
          <div className="aspect-square w-full animate-pulse rounded bg-slate-200" />
        )}
      </div>
      <p className="mt-5 text-xs text-mute">Adresse {c.symbol}</p>
      <p className="mt-1 select-all break-all rounded-lg bg-ink-700/60 p-3 font-mono text-sm text-text">{c.address}</p>
      <button className={`btn mt-3 ${status === "ok" ? "btn-ghost !border-info/50 !text-info" : "btn-ghost"}`} onClick={copy}>
        {status === "ok" ? <Check size={16} /> : <Copy size={16} />}
        {status === "ok" ? "Adresse copiée !" : status === "fail" ? "Copie impossible : sélectionnez l'adresse" : "Copier l'adresse"}
      </button>
      <p className="sr-only" role="status" aria-live="polite">{status === "ok" ? `Adresse ${c.name} copiée dans le presse-papiers` : ""}</p>
      <p className="mt-3 text-xs leading-relaxed text-mute">
        N&apos;envoyez que du {c.symbol} sur le réseau {c.name}. Un envoi depuis un autre réseau peut être définitivement perdu.
      </p>
    </article>
  );
}

export function CryptoDonations() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {CRYPTO_ADDRESSES.map((c) => (
        <CryptoCard key={c.symbol} c={c} />
      ))}
    </div>
  );
}
