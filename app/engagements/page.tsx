import InfoPageLayout from "@/components/InfoPageLayout";

export default function EngagementsPage() {
  return (
    <InfoPageLayout
      title="Nos Engagements"
      subtitle="Authenticité, clarté des prix et suivi de proximité."
      sections={[
        {
          heading: "Authenticité garantie",
          body: "Aucun compromis sur l’origine des produits proposés sur la boutique.",
        },
        {
          heading: "Transparence et accompagnement",
          body: "Informations claires sur l’utilisation des soins et disponibilité de notre équipe pour répondre à vos questions.",
        },
      ]}
    />
  );
}
