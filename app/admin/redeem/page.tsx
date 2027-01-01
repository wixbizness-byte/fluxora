import AdminPortal from "./admin-portal";

export const metadata = {
  title:"Membership links | Fluxora", description:"Manage Fluxora membership links.",
  robots:{index:false}, referrer:"no-referrer" as const,
};

export default function Page() {
  return <AdminPortal/>;
}
