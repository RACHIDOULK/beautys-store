import InfoPageLayout from "@/components/InfoPageLayout";

export default function AProposPage() {
  return (
    <InfoPageLayout
      title="Qui sommes-nous ?"
      subtitle="Beautys.ma — Une sélection exigence-qualité dédiée aux soins de la peau au Maroc."
      sections={[
        {
          heading: "Notre mission",
          body: "Rendre accessibles au Maroc des routines de soin efficaces et transparentes autour de marques reconnues comme ISDIN, CeraVe, The Ordinary et La Roche-Posay, avec une expérience d’achat simple et claire.",
        },
        {
          heading: "Notre ancrage à Salé",
          body: "Basés à Salé, nous accompagnons nos clients avec réactivité et conseil avant et après commande via WhatsApp.",
        },
      ]}
    />
  );
}
