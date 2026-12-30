import type { Metadata } from "next";
import { ArrowUpRight, FileText, GraduationCap, Store, UsersRound, Wrench } from "lucide-react";
import { Button } from "./components/fluxora/button";
import { Card } from "./components/fluxora/card";
import { PageContainer } from "./components/fluxora/page-container";
import { SectionHeading } from "./components/fluxora/section-heading";
import { SiteFooter } from "./components/fluxora/site-footer";
import { FxNav } from "./fx-nav";
import Cinematic from "./cinematic";
import {queryOne} from "./lib/supabase";
import {type Showcase,defaults,validItem} from "./showcase";
import {unstable_cache} from "next/cache";
import { HomeOutputGallery } from "./home-output-gallery";
import { MESSENGER_COMMUNITY_URL, TELEGRAM_COMMUNITY_URL } from "./lib/community-links";
import { loadHomepageContent } from "./lib/homepage-content";
import styles from "./home.module.css";

export const runtime = "nodejs";
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Fluxora — Create. Ideate. Generate.",
  description: "Explore Fluxora creator tools, prompts, community resources, and practical AI workflows.",
};

const destinations = [
  { title: "Fluxora Tools", description: "Access creator-focused tools and systems built to make ideas faster to execute.", href: "/tools", icon: Wrench, featured: true },
  { title: "Prompt Gallery", description: "Find supporting prompts and visual directions for the tools you use.", href: "/prompts", icon: FileText },
  { title: "Fluxora Community", description: "Connect with creators, resources, experiments, and practical feedback.", href: TELEGRAM_COMMUNITY_URL, icon: UsersRound, community: true },
  { title: "AI Course", description: "Learn practical AI content workflows through structured creator-first lessons.", href: "https://curzzo.com/communities/ai-content-creation-academy", icon: GraduationCap },
  { title: "Karousel", description: "Discover curated clothing finds, outfit inspiration, and affiliate shopping recommendations.", href: "https://karousel.shop", icon: Store },
] as const;

const campaigns=unstable_cache(async()=>{
  const {data,error}=await queryOne<Showcase>("homepage_showcase","select=items&id=eq.main");
  if(error||!Array.isArray(data?.items))return defaults;
  const items=data.items.filter(validItem).slice(0,10);
  return items.length?items:defaults;
},["fx-showcase-v1"],{revalidate:60});

export default async function HomePage() {
  const [content,items] = await Promise.all([loadHomepageContent(),campaigns()]);

  return (
    <main className={`fluxora-theme ${styles.page}`} data-home-theme="cinematic">
      <FxNav current="/"/>
      <Cinematic items={items}/>

      <PageContainer className={styles.content}>
        <section className={styles.destinations} data-destinations>
          <SectionHeading eyebrow="Explore Fluxora" title="More from Fluxora" />
          <div className={styles.destinationGrid}>
            {destinations.map((item) => {
              const Icon = item.icon;
              if ("community" in item && item.community) {
                return (
                  <Card className={styles.destinationCard} key={item.title}>
                    <Icon className={styles.destinationIcon} size={24} strokeWidth={1.8} />
                    <h2>{item.title}</h2>
                    <p>{item.description}</p>
                    <div className={styles.communityActions}>
                      <Button href={MESSENGER_COMMUNITY_URL} target="_blank" rel="noopener noreferrer" variant="secondary">Messenger <ArrowUpRight size={14} /></Button>
                      <Button href={TELEGRAM_COMMUNITY_URL} target="_blank" rel="noopener noreferrer">Telegram <ArrowUpRight size={14} /></Button>
                    </div>
                  </Card>
                );
              }
              return (
                <a className={`${styles.destinationLink} ${"featured" in item && item.featured ? styles.destinationLinkFeatured : ""}`} href={item.href} key={item.title} target={item.href.startsWith("http") ? "_blank" : undefined} rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}>
                  <Card className={styles.destinationCard}>
                    {"featured" in item && item.featured && <span className={styles.startHere}>Start here</span>}
                    <Icon className={styles.destinationIcon} size={24} strokeWidth={1.8} />
                    <h2>{item.title}</h2>
                    <p>{item.description}</p>
                    <span className={styles.cardAction}>{item.title === "Fluxora Tools" ? "Explore tools" : "Open"} <ArrowUpRight size={14} /></span>
                  </Card>
                </a>
              );
            })}
          </div>
        </section>

        <section className={styles.featuredTools}>
          <div className={styles.sectionSplitHead}>
            <SectionHeading eyebrow="Featured Fluxora tools" title="Start with what you want to make." />
            <a href="/tools">View all tools <ArrowUpRight size={14} /></a>
          </div>
          <div className={styles.toolPreviewGrid}>
            {content.tools.map((tool, index) => (
              <a className={`${styles.toolPreviewCard} ${index === 0 ? styles.toolPreviewPrimary : ""}`} href={tool.button_url || "/tools"} key={tool.id}>
                <div className={styles.toolPreviewImage}><img src={tool.image_url} alt="" loading="lazy" decoding="async" fetchPriority="low" /></div>
                <div className={styles.toolPreviewBody}>
                  <span>{tool.badge}</span>
                  <h2>{tool.title}</h2>
                  <strong>{tool.button_label || "Open tool"} <ArrowUpRight size={14} /></strong>
                </div>
              </a>
            ))}
          </div>
        </section>

        <section className={styles.outputsSection} aria-label="Actual outputs made with Fluxora">
          <SectionHeading eyebrow="Prompt gallery" title="Explore more examples" />
          <HomeOutputGallery rows={content.gallery} />
        </section>

        <section className={styles.faqSection}>
          <SectionHeading eyebrow="Frequently asked questions" title="What new users usually ask first." />
          <div className={styles.faqList}>
            {content.faqs.map((faq, index) => (
              <details className={styles.faqItem} key={faq.id} open={index === 0}>
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={styles.finalCta}>
          <div>
            <span>Ready when you are</span>
            <h2>Make something with Fluxora.</h2>
            <div className={styles.finalCtaActions}>
              <Button href="/tools">Explore Fluxora Tools <ArrowUpRight size={16} /></Button>
              <Button href="/start?quiz=1" variant="secondary">Help me choose</Button>
            </div>
          </div>
        </section>
      </PageContainer>

      <SiteFooter meta="Create. Ideate. Generate." />
    </main>
  );
}
