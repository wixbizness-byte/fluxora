import type { Metadata } from "next";
import { offers, recipient } from "../billing/data";
import { type Query, planId, payments } from "../billing/plans";
import CheckoutClient from "./checkout-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Checkout | Fluxora",
  description: "Review your Fluxora plan, GCash amount and payment confirmation steps.",
  robots: {index: false},
};

export default async function CheckoutPage({ searchParams }: {searchParams: Promise<Query>}) {
  const [params, plans, payment] = await Promise.all([searchParams, offers(), recipient()]);
  return <CheckoutClient plans={plans.filter(p => p.checkout_enabled === true)} payment={payment}
    initialId={planId(params.plan)} initialCount={payments(params.installments)} />;
}
