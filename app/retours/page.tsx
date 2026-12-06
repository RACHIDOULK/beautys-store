import InfoPageLayout from "@/components/InfoPageLayout";

export default function RetoursPage() {
  return (
    <InfoPageLayout
      title="Retourner un Produit"
      subtitle="Conditions d’échange ou de retour pour préserver l’hygiène et la sécurité des soins."
      sections={[
        {
          heading: "Produits scellés et non ouverts",
          body: "Pour des raisons strictes d’hygiène et de conservation cosmétique, seuls les produits non ouverts, dans leur emballage d’origine intact et non descellé, peuvent faire l’objet d’une demande sous 48h après réception.",
        },
        {
          heading: "Erreur de produit ou colis endommagé",
          body: "Si le produit reçu ne correspond pas à votre commande ou présente un défaut à l’arrivée, contactez-nous immédiatement au +212 6 95 33 88 01 ou sur contact@beautys.ma.",
        },
      ]}
    />
  );
}
