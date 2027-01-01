"use client";

import { type KeyboardEvent, useRef, useState } from "react";
import { PageContainer } from "../components/fluxora";
import ReferClient from "./refer-client";
import TaskBoard from "./task-board";
import MilestonesPanel from "./milestones-panel";
import ReferralTiersPanel from "./referral-tiers-panel";
import RewardWalletPanel from "./reward-wallet-panel";
import styles from "./referral-section-tabs.module.css";

type ReferralTab = "rewards" | "task" | "ranks";

const TABS: Array<{ id: ReferralTab; label: string }> = [
  { id: "rewards", label: "Rewards" },
  { id: "task", label: "Task" },
  { id: "ranks", label: "Ranks" },
];

export default function ReferralSectionTabs({
  initialTab = "rewards",
}: {
  initialTab?: ReferralTab;
}) {
  const [activeTab, setActiveTab] = useState<ReferralTab>(initialTab);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function selectTab(index: number) {
    const next = TABS[index];
    if (!next) return;
    setActiveTab(next.id);
    const url = new URL(window.location.href);
    if (next.id === "rewards") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next.id);
    window.history.replaceState(null, "", url);
    tabRefs.current[index]?.focus();
  }

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectTab((index + 1) % TABS.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectTab((index - 1 + TABS.length) % TABS.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectTab(0);
    } else if (event.key === "End") {
      event.preventDefault();
      selectTab(TABS.length - 1);
    }
  }

  return (
    <section className={styles.shell} aria-label="Referral dashboard">
      <div className={styles.tabsWrap}>
        <PageContainer>
          <div
            className={styles.tabs}
            role="tablist"
            aria-label="Referral dashboard"
          >
            {TABS.map((tab, index) => (
              <button
                key={tab.id}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`referral-tab-${tab.id}`}
                id={`referral-tab-button-${tab.id}`}
                className={activeTab === tab.id ? styles.activeTab : styles.tab}
                onClick={() => selectTab(index)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </PageContainer>
      </div>

      <div
        id={`referral-tab-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`referral-tab-button-${activeTab}`}
        className={activeTab === "task" ? styles.taskPanel : styles.panel}
        tabIndex={0}
      >
        {activeTab === "rewards" && (
          <>
            <ReferClient showRecentActivity={false} />
            <div id="reward-wallet">
              <RewardWalletPanel />
            </div>
            <MilestonesPanel />
          </>
        )}

        {activeTab === "task" && (
          <PageContainer>
            <TaskBoard />
          </PageContainer>
        )}

        {activeTab === "ranks" && <ReferralTiersPanel />}
      </div>
    </section>
  );
}
