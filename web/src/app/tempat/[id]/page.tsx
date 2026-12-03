import { HalamanDetail } from "./HalamanDetail";

export default async function Page({ params }: PageProps<"/tempat/[id]">) {
  const { id } = await params;
  return <HalamanDetail id={decodeURIComponent(id)} />;
}
