import { notFound } from "next/navigation";
import { ReviewHistory } from "@/components/review-history";

export const metadata = {title: "Revision audit"};

export default async function Page({params, searchParams}: {
  params: Promise<{id: string}>;
  searchParams: Promise<{attempt?: string | string[]; compare?: string | string[]}>;
}) {
  const {id} = await params;
  if (!/^[1-9]\d{0,19}$/.test(id) || BigInt(id) > 18446744073709551615n) notFound();
  const {attempt, compare} = await searchParams;
  return <ReviewHistory key={id} id={id} selected={typeof attempt === "string" ? attempt : undefined}
    comparison={typeof compare === "string" ? compare : undefined}/>;
}
