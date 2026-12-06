import { redirect } from "next/navigation";

export const instant = false;

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/produit/${encodeURIComponent(id)}`);
}
