import InfoPageLayout from "@/components/InfoPageLayout";

export default function LivraisonPage() {
  return (
    <InfoPageLayout
      title="Conditions de Livraison"
      subtitle="Expédition rapide et soignée depuis Salé vers les principales villes du Maroc."
      sections={[
        {
          heading: "Zones et délais de livraison",
          body: "Nous livrons partout au Maroc (Salé, Rabat, Casablanca, Marrakech, Tanger, Agadir, Fès...) sous 24h à 48h après confirmation de la commande.",
        },
        {
          heading: "Confirmation avant expédition",
          body: "Chaque commande fait l’objet d’une confirmation téléphonique ou WhatsApp afin de vérifier l’adresse exacte et vos disponibilités.",
        },
      ]}
    />
  );
}
