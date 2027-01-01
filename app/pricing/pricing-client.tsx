"use client";

import { useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Gift, ImageIcon, LockKeyhole, X } from "lucide-react";
import { FxNav } from "../fx-nav";
import { StudioFooter } from "../studio-footer";
import type { PricingResource } from "../content";
import { PaymentOptions, PlanMark, Timeline } from "../billing/controls";
import { catalogText, contact, duration, included, type Payments, type Plan, planUrl, peso, schedule, tier, title } from "../billing/plans";
import b from "../billing/billing.module.css";
import s from "./pricing-page.module.css";

const faqs = [
  ["What can I use for free?", "After setup, open Tools to get your daily code. You can use 20 generations across eligible Tools. Your balance resets at midnight Philippine time. Unused generations don’t carry over."],
  ["How does Tools only differ from Free?", "Free uses a daily code for 20 generations. With Tools only, use your member code for 30 days. The plan excludes paid plugins, the paid prompt library, courses and workflows."],
  ["Which plans renew?", "Tools only covers 30 days. Pay again to continue. Premium and Creator are one-time purchases, even when you split the price into installments."],
  ["How do installments work?", "Pay in two or three parts, 30 days apart, with no extra fees. Access starts after your first payment is verified. If you miss a payment, access pauses until you catch up. Magnific workflows unlock once Creator is fully paid."],
  ["Can I upgrade from Premium to Creator?", "Yes. Message Fluxora on Telegram to arrange payment of the price difference."],
  ["How do I activate my plan?", "Pay through GCash, then send your receipt and plan choice to Fluxora on Telegram for verification. Use the purchase link or code you receive to activate access. Your personal Canvas code is separate."],
  ["Do I need technical experience?", "No. Start with a product photo and follow the instructions in your chosen Tool."],
  ["Who runs Fluxora?", "Meimei Digital runs Fluxora and hosts the creator community on Telegram."],
];

const descriptions = {
  Tool: "For regular product photos and ads.",
  Premium: "For creators who use prompts and plugins.",
  Creator: "For projects that need full workflows.",
};
const types = { Tool: "Tools", CustomGPT: "Plugins", Workflow: "Workflows" } as const;
const categories = ["Tool", "CustomGPT", "Workflow"] as const;

function Art({resource}: {resource: PricingResource}) {
  const [failed, setFailed] = useState(false);
  if (!resource.image_url || failed) return <ImageIcon size={28} aria-hidden="true"/>;
  // The public catalog uses multiple external media hosts.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={resource.image_url} alt="" loading="lazy" onError={() => setFailed(true)}/>;
}

function PlanLink({plan, count}: {plan:Plan; count:Payments}) {
  return plan.checkout_enabled
    ? <a className={b.cta + (tier(plan) === "Premium" ? " " + b.primary : "")} href={planUrl("checkout",plan,count)}>
        Choose {title(plan)} <ArrowRight size={18} aria-hidden="true"/>
      </a>
    : <span className={s.disabled}>Checkout unavailable</span>;
}

function benefits(plan: Plan, resources: PricingResource[] | null) {
  function countOf(type: PricingResource["tool_type"], name: string) {
    const n = resources?.filter(r => included(r, plan) && r.tool_type === type).length;
    return n ? n + " " + (n === 1 ? name.slice(0,-1) : name) : name;
  }
  if (tier(plan) === "Tool") return [countOf("Tool","Tools"), "No daily code needed", "Renew every " + duration(plan)];
  const features = plan.features?.split(/\r?\n/).map(t => catalogText(t.replace(/^(?:\d+[.)]|[-•])\s+/, "").trim())).filter(Boolean) || [];
  const standard = tier(plan) === "Premium" ? "Prompts|Tools|Plugins|Courses|Web Access" : "Prompts+|Tools+|Plugins+|Courses+|Web Access+|Workflows|Secret Methods";
  if (features.length && features.join("|") !== standard) return features;
  const catalog = countOf("Tool","Tools") + " and " + countOf("CustomGPT","plugins");
  return tier(plan) === "Premium"
    ? [catalog, "Prompt library", "Courses and web access"]
    : ["Everything in Premium", catalog, countOf("Workflow","Workflows") + " and Secret Methods"];
}

function PlanCard({ plan, count, resources, active, onBrowse }: {
  plan: Plan; count: Payments; resources: PricingResource[] | null; active: boolean; onBrowse: () => void;
}) {
  const kind = tier(plan);
  const parts = schedule(plan, count);
  const split = parts.length > 1;
  return <article className={s.offer} data-kind={kind} data-active={active} aria-label={title(plan)}>
    <div className={s.mark}><PlanMark plan={plan}/></div>
    <h2>{title(plan)}</h2>
    <p className={s.description}>{descriptions[kind]}</p>
    <div className={s.price} aria-live="polite">
      <div><strong>{peso(parts[0].amount)}</strong><span>{split ? "today" : kind === "Tool" ? "/ month" : "once"}</span></div>
      <p>{split ? peso(plan.price_php) + " total · No added fees" : kind === "Tool" ? duration(plan) + " of access" : "No recurring payments"}</p>
    </div>
    <PlanLink plan={plan} count={count}/>
    {split && <Timeline plan={plan} count={count}/>}
    <ul>{benefits(plan, resources).map((item,i) => <li key={i}><Check size={16} aria-hidden="true"/>{item}</li>)}</ul>
    {split && kind === "Creator" && <p className={s.notice}><LockKeyhole size={15} aria-hidden="true"/>Magnific workflows unlock after the final payment.</p>}
    <button className={s.explore} onClick={onBrowse}>See what’s included <ChevronDown size={16} aria-hidden="true"/></button>
  </article>;
}

function Resources({ plan, resources, count }: {plan: Plan; resources: PricingResource[] | null; count: Payments}) {
  const [preview, setPreview] = useState<PricingResource | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [expanded,setExpanded] = useState(false);
  const items = resources?.filter(item => included(item,plan)) ?? [];
  const [category,setCategory] = useState<PricingResource["tool_type"] | "All">("All");
  const visible = category === "All" ? items : items.filter(r => r.tool_type === category);
  if (!items.length) return <p className={s.unavailable}>{resources ? "No resources listed for this plan yet." : "We couldn’t load the catalog."} <a className={b.link} href="/tools">Browse Tools</a></p>;
  return <>
    <div className={s.filters} role="group" aria-label="Resource type">
      {(["All",...categories] as const).map(key => {
        const n = key === "All" ? items.length : items.filter(r=>r.tool_type===key).length;
        return n ? <button key={key} aria-pressed={category === key} onClick={()=>{setCategory(key);setExpanded(false);}}>
          {key === "All" ? "All" : types[key]} <span>{n}</span></button> : null;
      })}
    </div>
    <div className={s.gallery}>
      {visible.slice(0, expanded ? undefined : 4).map(resource =>
        <button key={resource.slug} onClick={() => {setPreview(resource); modal.current?.showModal();}}>
          <span className={s.art}><Art resource={resource}/></span>
          <span className={s.caption}>{types[resource.tool_type]} <ArrowUpRight size={16}/></span>
          <strong>{catalogText(resource.title)}</strong>
        </button>)}
    </div>
    {visible.length > 4 && <button className={b.link} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
      {expanded ? "Show fewer" : "Show all " + visible.length} <ChevronDown size={16}/></button>}
    <dialog className={s.dialog} ref={modal} aria-labelledby="resource-title" onClose={()=>setPreview(null)}
      onClick={e=>{if(e.target===e.currentTarget) modal.current?.close();}}>
      <div>
        <button className={s.close} aria-label="Close preview" onClick={()=>modal.current?.close()}><X size={20}/></button>
        {preview && <>
          <div className={s.fullArt}><Art key={preview.slug} resource={preview}/></div>
          <div className={s.details}>
            <h2 id="resource-title">{catalogText(preview.title)}</h2>
            <p>{catalogText(preview.short_description || "Included with " + title(plan))}</p>
            {count > 1 && tier(plan)==="Creator" && <p>Magnific workflows require full payment.</p>}
            <PlanLink plan={plan} count={count}/>
          </div>
        </>}
      </div>
    </dialog>
  </>;
}

export default function PricingClient({plans,resources,initialId,initialCount}: {
  plans: Plan[]; resources: PricingResource[] | null; initialId:string; initialCount:Payments;
}) {
  const [count,setCount] = useState(initialCount);
  const [selectedId,setSelected] = useState(initialId);
  const selected = plans.find(p => p.id === selectedId) || plans[0];
  const [catalogId,setCatalog] = useState(initialId);
  const current = plans.find(p=>p.id === catalogId) || selected;
  const section = useRef<HTMLHeadingElement>(null);
  function choose(plan: Plan, n: Payments, browse=false) {
    setSelected(plan.id);
    setCount(n);
    setCatalog(plan.id);
    const url = new URL(location.href);
    url.searchParams.set("plan",plan.id);
    url.searchParams.set("installments",String(n));
    window.history.replaceState(null,"",url);
    if (browse) requestAnimationFrame(()=>{section.current?.focus({preventScroll:true});section.current?.scrollIntoView({behavior:"instant"});});
  }
  return <div className={b.page + " fluxora-theme fx-studio"}>
    <FxNav current="/pricing" action={{href:"/redeem",label:"Redeem code"}}/>
    <main className={s.main}>
      <div className={s.wrap}>
        <header className={s.intro}>
          <div><h1>Choose your plan</h1><p><a href="/start" className={s.freeIntro}>Start free</a> with 20 generations a day on eligible Tools.</p></div>
          {plans.some(p=>tier(p)!=="Tool") && <PaymentOptions label="Premium and Creator payments" count={count} onChange={n=>choose(selected,n)}/>}
        </header>
        {plans.length ? <>
          <div className={s.mobile} role="group" aria-label="Choose a plan to compare">
            {plans.map(p=><button key={p.id} aria-pressed={p.id===selected.id} onClick={()=>choose(p,count)}>
              {title(p)}<span>{peso(p.price_php)}</span></button>)}
          </div>
          <section className={s.grid} aria-label="Paid plans">
            {plans.map(plan=><PlanCard key={plan.id} plan={plan} count={count} resources={resources}
              active={plan.id===selected.id} onBrowse={()=>choose(plan,count,true)}/>)}
          </section>
          {count>1 && <p className={s.termsNote}>Payments are 30 days apart. A missed payment pauses access until you catch up.</p>}
        </> : <p role="alert" className={s.unavailable}>Paid plans are unavailable right now. <a href="/pricing" className={b.link}>Reload pricing</a></p>}
        <section className={s.free}>
          <div><Gift aria-hidden="true" size={23}/><h2>Free</h2></div>
          <p>20 generations a day on eligible Tools. No payment required.</p>
          <a className={b.link} href="/start">Get started <ArrowRight size={18}/></a>
        </section>
        {current && <section className={s.catalog}>
          <div className={s.sectionHead}>
            <h2 ref={section} tabIndex={-1}>What’s included</h2>
            <div className={s.switcher} role="group" aria-label="Compare included resources">
              {plans.map(plan=><button key={plan.id} onClick={()=>setCatalog(plan.id)} aria-pressed={current.id===plan.id}>{title(plan)}</button>)}
            </div>
          </div>
          <Resources key={current.id} plan={current} resources={resources} count={count}/>
        </section>}
        <section className={s.faq}>
          <div><h2>Before you buy</h2><a className={b.link} href={contact} target="_blank" rel="noopener noreferrer">Ask on Telegram <ArrowUpRight size={17}/></a></div>
          <div>{faqs.map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={18}/></summary><p>{a}</p></details>)}</div>
        </section>
      </div>
    </main>
    <StudioFooter/>
  </div>;
}
