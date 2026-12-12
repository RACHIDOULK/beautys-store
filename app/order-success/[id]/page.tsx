import Link from "next/link";
import { CheckCircle } from "lucide-react";
import CopyOrderIdButton from "@/components/CopyOrderIdButton";

export const instant = false;

export default async function OrderSuccessPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <CheckCircle className="w-24 h-24 text-green-500 mb-6" />
      <h1 className="text-4xl font-bold text-gray-900 mb-4">Merci pour votre commande !</h1>
      <p className="text-gray-600 mb-2">Votre commande a été enregistrée avec succès.</p>
      <p className="text-sm text-gray-500 mb-3">
        Numéro de commande à conserver pour le suivi :
      </p>
      <p className="text-xs text-gray-500 mb-8 font-mono break-all">
        {resolvedParams.id}
      </p>
      <CopyOrderIdButton orderId={resolvedParams.id} />

      <div className="flex flex-col items-center gap-3 sm:flex-row">
        <Link
          href="/suivi-commande"
          className="rounded-full bg-gray-900 px-8 py-3 font-bold text-white transition hover:bg-black"
        >
          Suivre ma commande
        </Link>
        <Link
          href="/"
          className="rounded-full border border-gray-300 px-8 py-3 font-bold transition hover:bg-gray-50"
        >
          Retour à la boutique
        </Link>
      </div>
    </div>
  );
}
