import TaskManager from "./manager";
export const metadata = {
  title: "Community tasks | Fluxora Admin",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function Page() {
  return <TaskManager />;
}
