import { FxNav } from "../fx-nav";
import { StudioFooter } from "../studio-footer";
import type { Metadata } from "next";
import { loadPublishedShopCards } from "../lib/shop-public-cards";
import ShopCardGrid from "./shop-card-grid";
import styles from "./shop-cards.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Digital Shop | Fluxora",
  description: "Explore Fluxora's curated digital catalog, visual previews, and product details.",
};


export default async function ShopPage() {
  const catalog = await loadPublishedShopCards();

  return (
    <div className={`fluxora-theme fx-studio ${styles.page}`} data-shop-theme="true">
      <FxNav current="/shop" action={{href:"/pricing",label:"View plans"}}/>
      <main className={styles.main}>
        <div className={styles.shell}>
          <header className={styles.hero}>
            <p className={styles.eyebrow}>Fluxora shop</p>
            <h1>Digital products</h1>
            <p className={styles.lead}>
              Preview upcoming releases. Purchases aren’t available yet.
            </p>
          </header>
          {catalog.status === "unavailable" ? (
            <div className={styles.empty} role="status">
              <h2>Catalog temporarily unavailable</h2>
              <p>Please check back shortly.</p>
            </div>
          ) : (
            <ShopCardGrid cards={catalog.cards} />
          )}
          <p className={styles.disclaimer}>
            Listings are informational previews only. No checkout or automatic supplier fulfillment
            is available on this page.
          </p>
        </div>
      </main>
      <StudioFooter/>
    </div>
  );
}
