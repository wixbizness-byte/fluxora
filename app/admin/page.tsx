import GoogleAdminGate from "./google-admin-gate";

export const metadata = {
  title: "Admin | Fluxora",
  description: "Manage Fluxora site content, pricing and member access.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <GoogleAdminGate workspace />;
}
