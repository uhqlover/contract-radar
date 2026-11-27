import { HeartHandshake } from "lucide-react";
import type { Metadata } from "next";
import { AdSlot } from "@/components/AdSlot";
import { CryptoDonations, PayPalButton } from "@/components/Donations";
import { PageHeader } from "@/components/ui";
import { PAYPAL } from "@/lib/site";

export const metadata: Metadata = { title: "Soutenir le projet", description: "CONTRACT RADAR est gratuit. Soutenez-le par un don volontaire PayPal, Litecoin, Bitcoin ou Solana." };

export default function SoutenirPage() {
  return (
    <>
      <PageHeader eyebrow="Dons volontaires" title="Soutenir le projet" />
      <div className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
        <section className="card relative overflow-hidden p-8 sm:p-10">
          <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-warn/10 blur-3xl" />
          <div className="relative flex flex-col gap-8 md:flex-row md:items-center">
            <div className="flex-1">
              <HeartHandshake className="text-warn" size={32} aria-hidden="true" />
              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-soft">
                CONTRACT RADAR est un projet indépendant créé pour rendre les contrats plus compréhensibles et aider chacun à repérer les
                changements importants. Le site est gratuit. Si tu souhaites soutenir son développement et contribuer à son maintien, tu peux faire
                un don volontaire. Merci pour ton soutien !
              </p>
              <ul className="mt-5 space-y-1 text-sm text-mute">
                <li>• Les dons sont entièrement facultatifs.</li>
                <li>• Aucune fonctionnalité n&apos;est réservée aux donateurs : tout reste accessible gratuitement.</li>
                <li>• Aucun paiement n&apos;est traité par ce site : les liens et adresses mènent directement à PayPal ou aux réseaux concernés.</li>
              </ul>
            </div>
            <div className="flex flex-col items-start gap-2 md:items-center">
              <PayPalButton />
              <p className="text-sm text-mute">PayPal : {PAYPAL.handle}</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="crypto" className="space-y-5">
          <div>
            <p className="eyebrow">Cryptomonnaies</p>
            <h2 id="crypto" className="mt-2 font-display text-2xl font-semibold">Don en Litecoin, Bitcoin ou Solana</h2>
            <p className="mt-2 max-w-3xl text-sm text-soft">
              Vérifiez toujours les premiers et derniers caractères de l&apos;adresse après l&apos;avoir collée dans votre portefeuille, et utilisez le
              réseau indiqué. Les transactions en cryptomonnaie sont irréversibles.
            </p>
          </div>
          <CryptoDonations />
        </section>
      </div>
      <AdSlot className="py-4" />
    </>
  );
}
