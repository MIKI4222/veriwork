import { notFound } from "next/navigation";
import { MilestoneRoom } from "@/components/milestones";
export default async function Page({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  if (!/^[1-9]\d{0,19}$/.test(id) || BigInt(id) > 18446744073709551615n) notFound();
  return <MilestoneRoom id={id}/>;
}