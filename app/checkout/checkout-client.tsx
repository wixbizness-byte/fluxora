"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, Info, LockKeyhole, Send, TicketCheck } from "lucide-react";
import { FxNav } from "../fx-nav";
import { StudioFooter } from "../studio-footer";
import type { PaymentSettings } from "../content";
import { PaymentOptions, PlanMark, Timeline } from "../billing/controls";
import { contact, duration, type Payments, type Plan, planUrl, peso, schedule, tier, title } from "../billing/plans";
import b from "../billing/billing.module.css";
import s from "./checkout.module.css";

function CopyButton({value, label}: {value: string; label: string}) {
  const [state,setState] = useState<"ready"|"copied"|"manual">("ready");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
      window.setTimeout(()=>setState("ready"),2400);
    } catch { setState("manual"); }
  }
  return <button className={s.copy} onClick={copy} aria-label={"Copy " + label} aria-live="polite">
    {state==="copied" ? <><Check size={16}/> Copied</> : state==="manual" ? "Select and copy manually" : <><Copy size={16}/> Copy</>}
  </button>;
}

function Receipt({plan, count, payment}: {plan: Plan; count: Payments; payment: PaymentSettings}) {
  const [failed,setFailed] = useState(false);
  const parts = schedule(plan,count);
  const split = parts.length > 1;
  const amount = parts[0].amount;
  const summary = title(plan) + " · " + (split ? "Payment 1 of " + parts.length : tier(plan)==="Tool" ? duration(plan) : "Full payment");
  return <section className={s.receipt} aria-labelledby="pay-heading">
    <div className={s.due}>
      <div className={s.receiptHead}><h2 id="pay-heading">Due today</h2><span>GCash</span></div>
      <div aria-live="polite" aria-atomic="true">
        <strong>{peso(amount)}</strong>
        <p>{summary}</p>
      </div>
    </div>
    <div className={s.transfer}>
      <h3>Send via GCash</h3>
      <p>Check the recipient and amount in GCash before sending.</p>
      <div className={s.destination}>
        <div><span>{payment.payment_label === "GCash payment only" ? "GCash number" : payment.payment_label || "GCash number"}</span>
          <div className={s.number}><strong>{payment.payment_number}</strong>
            <CopyButton label="GCash number" value={payment.payment_number}/></div>
        </div>
        {payment.qr_image_url && !failed && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={s.qr} src={payment.qr_image_url} alt={payment.qr_alt_text || "Fluxora GCash QR code"} onError={()=>setFailed(true)}/>
        )}
      </div>
    </div>
    <div className={s.confirm}>
      <h3>Send your receipt</h3>
      <p>Attach your GCash receipt on Telegram and include these order details.</p>
      <div className={s.summary}>
        <span>Fluxora {summary} · {peso(amount)}</span>
        <CopyButton key={summary} label="order details" value={"Fluxora " + summary + " · " + peso(amount)}/>
      </div>
      <a className={b.cta + " " + b.primary} href={contact} target="_blank" rel="noopener noreferrer">
        <Send size={18} aria-hidden="true"/>Open Telegram <ArrowUpRight size={17} aria-hidden="true"/>
      </a>
      <small>Fluxora verifies your payment before activating access. Opening Telegram won’t send a message.</small>
    </div>
  </section>;
}

export default function CheckoutClient({plans, payment, initialId, initialCount}: {
  plans: Plan[]; payment: PaymentSettings | null; initialId: string; initialCount: Payments;
}) {
  const [id,setId] = useState(initialId);
  const [count,setCount] = useState(initialCount);
  const plan = plans.find(p=>p.id===id);
  const parts = plan ? schedule(plan,count) : [];
  const split = parts.length>1;
  const back = plan ? planUrl("pricing",plan,count) : "/pricing";
  function choose(next:Plan,n:Payments) {
    const cycles = tier(next)==="Tool" ? 1 : n;
    setId(next.id);
    setCount(cycles);
    window.history.replaceState(null,"",planUrl("checkout",next,cycles));
  }
  return <div className={b.page + " fluxora-theme fx-studio"}>
    <FxNav current="/checkout" action={{href:back,label:"View plans"}}/>
    <main className={s.main}>
      <div className={s.wrap}>
        <div className={s.order}>
          <h1>Checkout</h1>
          <p>Choose your plan, then pay through GCash.</p>
          {id && !plan && plans.length>0 && <p className={s.alert} role="alert">This plan is unavailable. Choose another plan to continue.</p>}
          {plans.length>0 && <>
            <fieldset className={s.plans}>
              <legend>Choose your plan</legend>
              {plans.map(p=><label key={p.id}>
                <input type="radio" name="plan" value={p.id} checked={id===p.id} onChange={()=>choose(p,count)}/>
                <span className={s.option}>
                  <span className={s.art}><PlanMark plan={p}/></span>
                  <span className={s.name}><strong>{title(p)}</strong><small>{duration(p)}</small></span>
                  <b>{peso(p.price_php)}</b>
                  <span className={s.radio}>{id===p.id && <Check size={14} strokeWidth={3}/>}</span>
                </span>
              </label>)}
            </fieldset>
            {plan && <section className={s.schedule} aria-label="Payment terms">
              {tier(plan)!=="Tool" && <PaymentOptions count={count} onChange={n=>choose(plan,n)} label="How would you like to pay?"/>}
              {split && <Timeline count={count} plan={plan}/>}
              <div className={s.total}><span>Total price</span><strong>{peso(plan.price_php)}</strong></div>
              <p>{tier(plan)==="Tool" ? "Pay again after " + duration(plan) + " to continue using Tools only."
                : split ? "Payments are 30 days apart with no added fees. Missing a payment pauses access until you catch up." : "Pay once. No recurring payments."}</p>
              {split && tier(plan)==="Creator" && <p className={s.restriction}><LockKeyhole size={16} aria-hidden="true"/>Magnific workflows unlock after your final payment.</p>}
            </section>}
          </>}
          <a className={b.link} href="/redeem"><TicketCheck size={18} aria-hidden="true"/>Redeem a purchase code</a>
        </div>
        {!plans.length || !payment ? <section className={s.empty} role="alert">
          <Info size={26}/><h2>Checkout unavailable</h2>
          <p>We couldn’t verify the current payment details. Please wait to send money until they’re available.</p>
          <a className={b.cta} href={plan ? planUrl("checkout",plan,count) : "/checkout"}>Try again</a>
          <a className={b.link} href={contact} target="_blank" rel="noopener noreferrer">Contact Fluxora</a>
        </section> : plan ? <Receipt plan={plan} count={count} payment={payment}/>
        : <section className={s.empty}>
            <h2>Payment details</h2><p>Choose a plan to see the exact amount to send and the GCash number.</p>
            <a className={b.link} href="/pricing">Compare plans <ArrowUpRight size={18}/></a>
          </section>}
      </div>
    </main>
    <StudioFooter/>
  </div>;
}
