import { FxNav } from "../fx-nav";
import { StudioFooter } from "../studio-footer";
import type { Metadata } from "next";
import { Badge, PageContainer } from "../components/fluxora";
import ReferralSectionTabs from "./referral-section-tabs";
import styles from "./referral-section-tabs.module.css";

export const metadata: Metadata = {
  title: "Refer & Earn | Fluxora",
  description: "Share your Fluxora referral link, manage Premium-day rewards, use referral tools, and climb permanent referral ranks.",
};



export default function ReferPage() {
  return (
    <div className={`fluxora-theme fx-studio ${styles.page}`}>
      <FxNav current="/refer" action={{href:"/pricing",label:"Pricing"}}/>
      <main className={styles.main}>
        <PageContainer>
          <section className={styles.intro} aria-labelledby="refer-heading">
            <Badge variant="brand">Refer & Earn</Badge>
            <h1 id="refer-heading">Referral rewards</h1>
            <p>
              Share your link, track referrals and check your rewards.
            </p>
          </section>
        </PageContainer>
        <ReferralSectionTabs />
      </main>
      <StudioFooter/>
    </div>
  );
}
