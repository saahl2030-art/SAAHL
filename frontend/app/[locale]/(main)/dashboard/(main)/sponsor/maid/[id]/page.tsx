import { MaidDetailsClient } from "./MaidDetailsClient";

export default async function MaidDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MaidDetailsClient initialId={id} />;
}
