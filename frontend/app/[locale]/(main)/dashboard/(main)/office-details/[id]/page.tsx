import { OfficeProfileClient } from "./OfficeProfileClient";

export default async function OfficeProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OfficeProfileClient initialId={id} />;
}
