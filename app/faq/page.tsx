import InfoPageLayout from "@/components/InfoPageLayout";

export default function FaqPage() {
  return (
    <InfoPageLayout
      title="Questions Fréquentes (FAQ)"
      subtitle="Réponses rapides sur l’authenticité, la livraison et le paiement à la livraison."
      sections={[
        {
          heading: "Les produits sont-ils 100% authentiques ?",
          body: "Oui, tous nos soins et cosmétiques (ISDIN, CeraVe, The Ordinary, La Roche-Posay...) proviennent de circuits d’approvisionnement fiables et vérifiés.",
        },
        {
          heading: "Comment fonctionne le paiement à la livraison (COD) ?",
          body: "Vous commandez en quelques secondes sans carte bancaire et vous réglez le montant en espèces directement au livreur lors de la réception de votre colis.",
        },
        {
          heading: "Quels sont les délais de livraison au Maroc ?",
          body: "La livraison s’effectue généralement sous 24h à 48h ouvrables selon votre ville, avec confirmation préalable par téléphone ou WhatsApp.",
        },
      ]}
    />
  );
}
