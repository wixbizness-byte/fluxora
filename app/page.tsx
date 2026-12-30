import type { Metadata } from "next";
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  MessagesSquare,
  ShoppingBag,
  Plus,
} from "lucide-react";
import Thumbnail from "./thumbnail";
import { StudioFooter } from "./studio-footer";
import { FxNav } from "./fx-nav";
import Cinematic from "./cinematic";
import { queryOne } from "./lib/supabase";
import { type Showcase, defaults, validItem } from "./showcase";
import { unstable_cache } from "next/cache";
import { HomeOutputGallery } from "./home-output-gallery";
import {
  MESSENGER_COMMUNITY_URL,
  TELEGRAM_COMMUNITY_URL,
} from "./lib/community-links";
import { loadHomepageContent } from "./lib/homepage-content";
import styles from "./home.module.css";

export const runtime = "nodejs";
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Fluxora — Create. Ideate. Generate.",
  description:
    "Explore Fluxora creator tools, prompts, community resources, and practical AI workflows.",
};

const campaigns = unstable_cache(
  async () => {
    const { data, error } = await queryOne<Showcase>(
      "homepage_showcase",
      "select=items&id=eq.main",
    );
    if (error || !Array.isArray(data?.items)) return defaults;
    const items = data.items.filter(validItem).slice(0, 10);
    return items.length ? items : defaults;
  },
  ["fx-showcase-v1"],
  { revalidate: 60 },
);

export default async function HomePage() {
  const [content, items] = await Promise.all([
    loadHomepageContent(),
    campaigns(),
  ]);

  return (
    <main
      className={`fluxora-theme ${styles.page}`}
      data-home-theme="cinematic"
    >
      <FxNav current="/" />
      <Cinematic items={items} />

      <div className={styles.content}>
        <section className={styles.tools}>
          <div className={styles.heading}>
            <h2>Featured tools</h2>
            <a href="/tools">
              All tools <ArrowRight size={17} />
            </a>
          </div>
          {content.tools.map((tool, i) => (
            <a
              className={styles.tool}
              href={tool.button_url || "/tools"}
              key={tool.id}
            >
              <span className={styles.number} aria-hidden="true">
                0{i + 1}
              </span>
              <div className={styles.picture}>
                <Thumbnail
                  src={tool.image_url}
                  sizes="(max-width: 620px) 30vw, 228px"
                />
              </div>
              <div className={styles.toolPreviewBody}>
                <span>{tool.badge}</span>
                <h3>{tool.title}</h3>
                {tool.description && <p>{tool.description}</p>}
              </div>
              <span className={styles.go}>
                <span>{tool.button_label || "Open tool"}</span>
                <ArrowUpRight size={20} />
              </span>
            </a>
          ))}
        </section>
        <section
          className={styles.gallery}
          aria-label="Examples from the prompt gallery"
        >
          <div className={styles.heading}>
            <h2>Prompt gallery</h2>
            <a href="/prompts">
              All prompts <ArrowRight size={17} />
            </a>
          </div>
          <HomeOutputGallery rows={content.gallery} />
        </section>
        <section className={styles.destinations} data-destinations>
          <div className={styles.community}>
            <MessagesSquare size={28} />
            <h2>Meet other creators</h2>
            <p>
              Share a draft, ask for feedback or see how other sellers make
              their ads.
            </p>
            <div>
              <a
                href={MESSENGER_COMMUNITY_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Messenger <ArrowUpRight size={16} />
              </a>
              <a
                href={TELEGRAM_COMMUNITY_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Telegram <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
          <div className={styles.more}>
            <a
              className={styles.destinationCard}
              href="https://curzzo.com/communities/ai-content-creation-academy"
              target="_blank"
              rel="noopener noreferrer"
            >
              <BookOpen />
              <div>
                <h3>AI content course</h3>
                <p>Learn how to plan and make product content.</p>
              </div>
              <ArrowUpRight />
            </a>
            <a
              className={styles.destinationCard}
              href="https://karousel.shop"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ShoppingBag />
              <div>
                <h3>Karousel</h3>
                <p>Find clothes and outfit ideas for your next shoot.</p>
              </div>
              <ArrowUpRight />
            </a>
          </div>
        </section>
        <section className={styles.faq}>
          <div>
            <h2>Common questions</h2>
            <a
              href={MESSENGER_COMMUNITY_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ask the community <ArrowUpRight size={16} />
            </a>
          </div>
          <div>
            {content.faqs.map((faq, i) => (
              <details key={faq.id} open={i === 0}>
                <summary>
                  {faq.question}
                  <Plus size={20} />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
      <section className={styles.final}>
        <div className={styles.content}>
          <h2>
            What will you
            <br />
            make <em>next?</em>
          </h2>
          <div>
            <a href="/start?quiz=1">
              Start creating <ArrowRight size={18} />
            </a>
            <a href="/tools">
              Browse tools <ArrowUpRight size={18} />
            </a>
          </div>
        </div>
      </section>
      <StudioFooter />
    </main>
  );
}
