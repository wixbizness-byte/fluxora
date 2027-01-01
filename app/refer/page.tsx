import { FxNav } from "../fx-nav";
import { StudioFooter } from "../studio-footer";
import type { Metadata } from "next";
import { Badge, PageContainer } from "../components/fluxora";
import ReferralSectionTabs from "./referral-section-tabs";
import styles from "./referral-section-tabs.module.css";

export const metadata: Metadata = {
  title: "Refer & Earn | Fluxora",
  description:
    "Share your Fluxora referral link, manage Premium-day rewards, complete community tasks, and climb permanent referral ranks.",
};

export default async function ReferPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  return (
    <div className={`fluxora-theme fx-studio ${styles.page}`}>
      <FxNav current="/refer" action={{ href: "/pricing", label: "Pricing" }} />
      <main className={styles.main}>
        <PageContainer>
          <section className={styles.intro} aria-labelledby="refer-heading">
            <Badge variant="brand">Refer & Earn</Badge>
            <h1 id="refer-heading">Community rewards</h1>
            <p>Invite friends or complete tasks to earn Premium days.</p>
          </section>
        </PageContainer>
        <ReferralSectionTabs
          initialTab={tab === "task" || tab === "ranks" ? tab : "rewards"}
        />
      </main>
      <StudioFooter />
    </div>
  );
}
