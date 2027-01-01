import GuestForm from "./guest-form";
import CheckoutPortal from "./checkout-portal";

export const metadata = {
  title:"Redeem membership | Fluxora", description:"Check a purchase code and activate your Fluxora membership.",
  robots:{index:false}, referrer:"no-referrer" as const,
};

export default async function Page({searchParams}:{searchParams:Promise<{order?:string;plan?:string}>}) {
  const {order,plan} = await searchParams;
  if (typeof order === "string" && /^[0-9a-f-]{36}$/.test(order)) return <CheckoutPortal query={"?order="+order}/>;
  if (typeof plan === "string" && ["tool","premium","creator"].includes(plan)) return <CheckoutPortal query={"?plan="+plan}/>;
  return <GuestForm/>;
}
