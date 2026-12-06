import InfoPageLayout from "@/components/InfoPageLayout";

export default function PaiementPage() {
  return (
    <InfoPageLayout
      title="Moyens de Paiement"
      subtitle="Simplicité et sécurité à chaque étape de votre commande."
      sections={[
        {
          heading: "Paiement à la livraison (Cash on Delivery)",
          body: "Le moyen principal sur Beautys.ma : vous payez en espèces au moment de la remise du colis.",
        },
      ]}
    />
  );
}
