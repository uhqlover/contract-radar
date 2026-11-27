"use client";

import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { storageEstimate, wipeEverything } from "@/lib/db";
import { ADS } from "@/lib/site";
import { setAdConsent, useAdConsent } from "./AdSlot";
import { formatBytes } from "./ui";

export function DataControls() {
  const [info, setInfo] = useState<{ count: number; watches: number; bytes?: number } | null>(null);
  const [done, setDone] = useState(false);
  const consent = useAdConsent();

  useEffect(() => {
    storageEstimate().then(setInfo).catch(() => setInfo({ count: 0, watches: 0 }));
  }, [done]);

  async function wipe() {
    if (!window.confirm("Supprimer définitivement toutes les données de CONTRACT RADAR enregistrées sur cet appareil (analyses, surveillances, préférences) ?")) return;
    await wipeEverything();
    setDone(true);
  }

  return (
    <div className="card space-y-4 p-5">
      <p className="text-sm text-soft">
        Sur cet appareil : <strong className="text-text">{info?.count ?? "…"}</strong> analyse(s), <strong className="text-text">{info?.watches ?? "…"}</strong> document(s) suivi(s)
        {info?.bytes !== undefined ? ` · ${formatBytes(info.bytes)} utilisés par le site` : ""}.
      </p>
      <button className="btn btn-danger" onClick={wipe}>
        <Trash2 size={16} /> Supprimer toutes mes données locales
      </button>
      {done && <p role="status" className="text-sm text-info">Toutes les données locales ont été supprimées.</p>}
      {ADS.enabled && (
        <div className="border-t border-line pt-4 text-sm text-soft">
          Publicités : {consent === "yes" ? "acceptées" : consent === "no" ? "refusées" : "aucun choix enregistré"}.{" "}
          {consent && consent !== "ssr" && (
            <button className="text-cyan underline" onClick={() => setAdConsent(null)}>Modifier mon choix</button>
          )}
        </div>
      )}
    </div>
  );
}
