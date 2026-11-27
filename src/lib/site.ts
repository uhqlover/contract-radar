/** Données de dons — NE PAS MODIFIER sans vérifier chaque caractère. */
export const PAYPAL = { handle: "@GuzzeVz", url: "https://paypal.me/GuzzeVz" } as const;

export const CRYPTO_ADDRESSES = [
  { symbol: "LTC", name: "Litecoin", network: "Réseau Litecoin (LTC)", address: "LWHMqCWL56tChfZjpworcq7PqH2vVPuTB5", color: "#a5b4c4" },
  { symbol: "BTC", name: "Bitcoin", network: "Réseau Bitcoin (BTC) — adresse SegWit bc1", address: "bc1qlatpt8qddvjjasmr7eejqucg7yvk8zk3gegmvq", color: "#f7931a" },
  { symbol: "SOL", name: "Solana", network: "Réseau Solana (SOL)", address: "J8Z4pNmM4qi2v7G7Sy5jq29eKrnsU72FfTv5FhLAVtey", color: "#14f195" },
] as const;

export const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/analyser", label: "Analyser" },
  { href: "/comparer", label: "Comparer" },
  { href: "/bibliotheque", label: "Bibliothèque" },
  { href: "/surveillance", label: "Surveillance" },
  { href: "/assistant", label: "Assistant" },
  { href: "/a-propos", label: "À propos" },
  { href: "/soutenir", label: "Soutenir" },
] as const;

/**
 * Publicité : désactivée tant que NEXT_PUBLIC_ADSENSE_CLIENT n'est pas défini.
 * Voir README (« Publicité ») : incompatible avec l'offre Vercel Hobby (usage non commercial).
 */
export const ADS = {
  client: process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "",
  slot: process.env.NEXT_PUBLIC_ADSENSE_SLOT ?? "",
  get enabled() {
    return /^ca-pub-\d{10,20}$/.test(this.client) && /^\d{6,12}$/.test(this.slot);
  },
};
