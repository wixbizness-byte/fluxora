"use client";

import Link from "next/link";

import { useEffect, useState, type FormEvent } from "react";
import { Check, CircleCheck, Copy, TicketCheck } from "lucide-react";
import { manualLink, type Claim } from "./api";
import s from "./flow.module.css";

const prettyDate = (date?: string | null) => date
  ? new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" }).format(new Date(date))+" PHT"
  : "No expiry";

export default function GuestForm() {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [custom, setCustom] = useState("");
  const [offer, setOffer] = useState<Claim>();
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let current = true;
    function readLink() {
      const token = new URLSearchParams(location.hash.slice(1)).get("code");
      setError("");
      setOffer(undefined);
      setCode(token || "");
      setBusy(Boolean(token));
      setCustom("");
      setCopied(false);
      if (!token) return;
      // A link preview never includes buyer details or confirms the voucher.
      manualLink(token).then(data => {
        if (!current || location.hash !== originalHash) return;
        if (data.error) setError(data.error);
        else setOffer(data);
      }).catch(() => {
        if (current) setError("Couldn’t open this link. Try again.");
      }).finally(() => { if (current) setBusy(false); });
    }
    const originalHash = location.hash;
    const frame = requestAnimationFrame(readLink);
    const reload = () => location.reload();
    window.addEventListener("hashchange", reload);
    return () => {
      current = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", reload);
    };
  }, []);

  function removeLink() {
    history.replaceState(history.state, "", location.pathname + location.search);
    setCode("");
    setCustom("");
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const data = offer
        ? await manualLink(code, { name, email, custom })
        : await manualLink(code);
      if (data.error) setError(data.error);
      else {
        if (data.done) removeLink();
        setOffer(data);
      }
    } catch {
      setError("Connection interrupted. Check your membership before trying again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!offer?.accessCode) return;
    try {
      await navigator.clipboard.writeText(offer.accessCode);
      setCopied(true);
    } catch { setError("Select the code above and copy it manually."); }
  }

  const summary = offer && <div className={s.box}>
    <span className={s.pill}>{offer.done ? "Activated" : "Your plan"}</span>
    <h2>{offer.tier} · {offer.days ? offer.days+(offer.days===1?" day":" days") : "Lifetime"}</h2>
    {offer.days && <small>{offer.done ? "Expires" : "Estimated expiry"} · {prettyDate(offer.expires)}</small>}
    {offer.done && <strong>{email.trim().toLowerCase()}</strong>}
  </div>;
  return <main className={s.screen}><section className={s.card}>
    <Link prefetch={false} href="/" className={s.brand}>Fluxora</Link>
    {offer?.done ? <>
      <CircleCheck color="#b9f500" size={40}/>
      <h1>Membership activated</h1>
      <div className={s.stack}>
        {summary}
        {offer.keptCode
          ? <p>Your existing access code still works. You can find it in Member → Access.</p>
          : <div className={s.box}>
              <small>Your private access code</small>
              <div className={s.code}>{offer.accessCode}</div>
              <button type="button" className={s.link} onClick={copy}>
                {copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? "Copied" : "Copy code"}
              </button>
            </div>}
        {error && <p role="alert" className={s.error}>{error}</p>}
        <a className={s.primary} href="/tools">Open Tools</a>
        <a className={s.link} href="/member?section=access">Go to Member</a>
      </div>
    </> : <>
      <h1 aria-live="polite">{offer ? "Activate your membership" : busy ? "Checking your link…" : "Redeem your membership"}</h1>
      {offer ? <p>Enter your details below. No Google sign-in needed.</p> :
        !busy && <p>Enter the purchase code you received from Fluxora. You can review your plan before activating it.</p>}
      <form className={s.stack} onSubmit={submit} method="post">
        {offer ? <>
          {summary}
          <label className={s.field}>Your name
            <input required maxLength={60} autoComplete="name" value={name} disabled={busy}
              onChange={e=>setName(e.target.value)} placeholder="Name for your membership"/>
          </label>
          <label className={s.field}>Gmail address
            <input required type="email" maxLength={74} autoComplete="email" autoCapitalize="none"
              spellCheck={false} value={email} disabled={busy} onChange={e=>setEmail(e.target.value)}
              placeholder="yourname@gmail.com"/>
            <small>{offer.restricted ? "Use the Gmail address your link was issued for." :
              "Check the spelling. Each Gmail address can activate this link once."}</small>
          </label>
          <label className={s.field}>Personal code for new members (optional)
            <input minLength={4} maxLength={32} pattern="[A-Za-z0-9]{4,32}" autoComplete="off"
              autoCapitalize="none" spellCheck={false} value={custom} disabled={busy}
              onChange={e=>setCustom(e.target.value)} placeholder="Leave blank to generate a code"/>
            <small>4–32 letters or digits. No spaces or symbols. Existing members keep their current code.</small>
          </label>
          <small>For an active plan, this offer must improve the tier or expiry without reducing either. Days don’t stack.</small>
        </> : !busy && <label className={s.field}>Purchase code
          <input required maxLength={64} value={code} onChange={e=>setCode(e.target.value)}
            autoComplete="off" spellCheck={false} placeholder="Paste your purchase code"/>
          <small>Your personal Canvas code is separate.</small>
        </label>}
        {error && <p role="alert" className={s.error}>{error}</p>}
        {(!busy || offer) && <button disabled={busy} className={s.primary}>
          <TicketCheck size={18}/>{busy ? "Activating…" : offer ? "Activate membership" : "Check code"}
        </button>}
        {offer && <button type="button" className={s.link} disabled={busy}
          onClick={()=>{ removeLink(); setOffer(undefined); }}>Use another code</button>}
      </form>
      {!busy && !offer && <a className={s.back} href="/member">Back to Member</a>}
    </>}
  </section></main>;
}
