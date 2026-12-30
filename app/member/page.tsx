import { FxNav } from "../fx-nav";
import { StudioFooter } from "../studio-footer";
import type { Metadata } from "next";
import MemberAuthGate from "./member-auth-gate";
import MemberSections from "./member-sections";
import { MemberAccountHero, MemberOverviewProvider } from "./member-overview";
import { PageContainer } from "../components/fluxora";
import styles from "./member-shell.module.css";

export const metadata: Metadata = {
  title: "Member | Fluxora",
  description: "Manage your Fluxora progress, profile, membership, access, and registered devices from one member hub.",
};

export default function MemberPage() {
  return (
    <div className={`fluxora-theme fx-studio ${styles.page}`}>
      <FxNav current="/member" action={{href:"/refer",label:"Refer & earn"}}/>

      <main>
        <PageContainer className={styles.intro}>
          <p className={styles.eyebrow}>Fluxora Member</p>
          <h1>Your workspace</h1>
          <p>Check your plan, update your profile and track your rewards.</p>
        </PageContainer>

        <MemberAuthGate>
          <MemberOverviewProvider>
            <PageContainer>
              <MemberAccountHero />
            </PageContainer>
            <MemberSections />
          </MemberOverviewProvider>
        </MemberAuthGate>
      </main>

      <StudioFooter/>
    </div>
  );
}
