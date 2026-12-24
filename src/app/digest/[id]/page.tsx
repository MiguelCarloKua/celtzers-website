import OpenDigest from "@/components/OpenDigest";

export default async function DigestPage({ params }: { params: Promise<{ id: string }> }) {
  return <OpenDigest id={(await params).id} />;
}
