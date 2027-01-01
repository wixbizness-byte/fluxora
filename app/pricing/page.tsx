import type { Metadata } from "next";
import { offers, catalog } from "../billing/data";
import { planId, payments, type Query } from "../billing/plans";
import PricingClient from "./pricing-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Pricing | Fluxora",
  description: "Compare Free, Tools only, Premium and Creator access, resources and payment options.",
};

export default async function PricingPage({ searchParams }: { searchParams: Promise<Query> }) {
  const [params, plans, resources] = await Promise.all([searchParams, offers(), catalog()]);
  return <PricingClient plans={plans} resources={resources}
    initialId={planId(params.plan) || "premium"} initialCount={payments(params.installments)} />;
}
