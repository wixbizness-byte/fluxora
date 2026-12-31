import { redirect } from "next/navigation";
import type { Metadata } from "next";
import StartGuide from "./start-guide";
import polish from "./start-polish.module.css";

export const metadata: Metadata = {
  title: "Start with Fluxora | Fluxora",
  description: "Set up your account or find the right creator tool.",
};

export default async function StartPage({
  searchParams,
}: {
  searchParams: Promise<{ quiz?: string }>;
}) {
  if ((await searchParams).quiz !== "1") redirect("/tools/welcome?setup=1");
  return (
    <div className={polish.wrapper}>
      <StartGuide />
    </div>
  );
}
