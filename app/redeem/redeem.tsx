"use client";

import Link from "next/link";

import { useEffect, useState } from "react";
import { ArrowRight, CircleCheck, TicketCheck } from "lucide-react";

import { checkout, claim, loginUrl, type Claim } from "./api";
import s from "./flow.module.css";

const storageKey = "fluxora.pendingVoucher";
const date = (value?:string|null) => value ? new Intl.DateTimeFormat("en-PH",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Manila"}).format(new Date(value))+" PHT" : "No expiry";
const term = (days?:number|null) => days ? days+(days===1?" day":" days") : "Lifetime";

export default function Redeem({initialName,email,admin,inbox,inboxError,plans,query}:{
  initialName:string;email?:string;admin?:boolean;query:string;inboxError:boolean;
  inbox:{id:string;inbox_code:string;tier:string;days:number|null}[];
  plans:{id:string;tier:string;days:number|null;cents:number}[];
}) {
  const [name,setName] = useState(initialName);
  const [linked,setLinked] = useState(false);
  const [code,setCode] = useState("");
  const [custom,setCustom] = useState("");
  const [result,setResult] = useState<Claim>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [ready,setReady] = useState(false);
  const waiting = query.startsWith("?order=") && !inbox.some(item=>query==="?order="+item.id);

  useEffect(()=>{
    let current = true;
    const frame = requestAnimationFrame(()=>{
      const fromLink = new URLSearchParams(location.hash.slice(1)).get("code");
      let pending = fromLink || "";
      try {
        if (fromLink !== null) {
          sessionStorage.removeItem(storageKey);
          if (/^[A-Fa-f0-9]{32}$/.test(pending)) {
            sessionStorage.setItem(storageKey,JSON.stringify({query,code:pending,until:Date.now()+1800000}));
            history.replaceState(history.state,"",location.pathname+location.search);
          }
        } else {
          const saved = JSON.parse(sessionStorage.getItem(storageKey)||"null");
          if (saved?.until>Date.now() && saved.query===query) pending=saved.code;
        }
      } catch { /* Keep a newly opened link usable even without browser storage. */ }
      const valid = /^[A-Fa-f0-9]{32}$/.test(pending);
      setCode(valid ? pending : "");
      setLinked(valid);
      setReady(true);
      if (valid && email && !admin) {
        // Preview only. Neither a link scanner nor a page load can consume access.
        setBusy(true);
        claim(email,pending,"",false).then(response=>{
          if (!current) return;
          if (response.error) setError(response.error);
          else setResult(response);
          if (response.done) {
            try { sessionStorage.removeItem(storageKey); } catch {}
          }
        }).catch(()=>{
          if (current) setError("Couldn’t load this link. Please try again.");
        }).finally(()=>{ if (current) setBusy(false); });
      }
    });
    return ()=>{ current=false; cancelAnimationFrame(frame); };
  },[email,admin,query]);

  useEffect(()=>{
    if (!email || !waiting || code || result) return;
    const url = new URL(location.href);
    const attempt = Number(url.searchParams.get("check"))||0;
    if (attempt>=5) return;
    const timer = setTimeout(()=>{
      url.searchParams.set("check",String(attempt+1));
      location.replace(url.href);
    },3000);
    return ()=>clearTimeout(timer);
  },[email,waiting,code,result]);

  function clearLink() {
    setResult(undefined);
    setLinked(false);
    setCode("");
    setCustom("");
    setError("");
    try { sessionStorage.removeItem(storageKey); } catch {}
  }
  function remember() {
    try {
      if (code.trim() && /^[A-Fa-f0-9]{32}$/.test(code.trim())) sessionStorage.setItem(storageKey,JSON.stringify({query,code,until:Date.now()+1800000}));
      else sessionStorage.removeItem(storageKey);
    } catch { /* manual entry is still available */ }
  }
  async function check(confirm:boolean) {
    if (!email || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await claim(email,code,custom,confirm,name);
      if (response.error) setError(response.error);
      else {
        setResult(response);
        if (response.done) {
          setCustom("");
          setCode("");
          try { sessionStorage.removeItem(storageKey); } catch {}
        }
      }
    } catch { setError("Connection interrupted. Check Member or try this code again."); }
    finally { setBusy(false); }
  }
  async function buy(plan:string) {
    if (!email || busy) return;
    setBusy(true);
    try {
      const response = await checkout(email,plan);
      if (response.url) return location.assign(response.url);
      setError(response.error || "Checkout unavailable.");
    } catch { setError("Checkout interrupted. Please try again."); }
    setBusy(false);
  }
  const input = <label className={s.field}>Purchase code
    <input required={Boolean(email)} placeholder="Paste your purchase code" maxLength={64} value={code}
      onChange={e=>{setCode(e.target.value);setError("");}} autoComplete="off" spellCheck={false} disabled={!ready||busy}/>
  </label>;
  return <main className={s.screen}><section className={s.card}>
    <Link prefetch={false} href="/" className={s.brand}>Fluxora</Link>
    {result?.done ? <>
      <CircleCheck color="#b9f500" size={40}/>
      <h1>{result.repeat?"Already redeemed":"You’re all set!"}</h1>
      <p>{result.repeat?"This purchase has already been applied to your account.":"Your membership is active."}</p>
      <div className={s.stack}>
        <div className={s.box}><strong>{result.tier} · {term(result.days)}</strong>{email}<small>{result.repeat?"Original expiry":"Access until"} · {date(result.expires)}</small></div>
        {result.accessCode && <div><small>Your private Fluxora access code</small><div className={s.code}>{result.accessCode}</div><small>Keep this private. You can also find it in Member → Access.</small></div>}
        <a className={s.primary} href="/member?section=access">Go to Member <ArrowRight size={18}/></a>
      </div>
    </> : <>
      <h1>{result?"Your membership details":linked?"Activate your membership":"Redeem your code"}</h1>
      <p>{email?"Access goes to the Google account below.":"Sign in with the Google account you want to use for Fluxora."}</p>
      {!email ? <form className={s.stack} onSubmit={event=>{event.preventDefault();remember();location.assign(loginUrl(query));}}>
        {linked ? <div className={s.box}><strong>Membership link received</strong>
          <small>Sign in to review your plan and fill in your details. You won’t need to enter a purchase code.</small>
        </div> : <>{input}<small>You can also enter the code after signing in.</small></>}
        <button disabled={!ready} className={s.primary}>Continue with Google <ArrowRight size={17}/></button>
      </form> : <div className={s.stack}>
        <form className={s.box} action={"/prompts/logout?returnTo="+encodeURIComponent("/redeem"+query)} method="post" onSubmit={remember}>
          <small>Google account for this membership</small>
          <strong>{email}</strong><div className={s.row}><button className={s.link} disabled={busy}>Switch account</button></div>
        </form>
        {admin ? <a className={s.primary} href="/admin/redeem">Manage membership links</a> :
        <form style={{marginTop:0}} className={s.stack} onSubmit={e=>{e.preventDefault();void check(Boolean(result));}}>
          {linked && !result ? <div className={s.box} role="status">
            {busy ? "Checking your link…" : "Membership link"}
          </div> : !result ? <>
            {inboxError && <p role="alert">Couldn’t load purchases. Refresh to try again.</p>}
            {waiting && <div role="status" className={s.box}>Waiting for payment confirmation. If you already redeemed, check Member before paying again.<button type="button" className={s.link} onClick={()=>location.reload()}>Refresh</button></div>}
            {inbox.map(item=><div className={s.box} key={item.id}>
              <strong>Paid · {item.tier} · {term(item.days)}</strong><span className={s.code}>{item.inbox_code}</span>
              <button type="button" disabled={busy} className={s.link} onClick={()=>{setCode(item.inbox_code);setError("");}}>Use this code</button>
            </div>)}
            {input}
          </> : <>
            <div className={s.box}><span className={s.pill}>Your membership</span>
              <h2>{result.tier} · {term(result.days)}</h2><small>Estimated expiry · {date(result.expires)}</small></div>
            <label className={s.field}>Your name
              <input required maxLength={60} autoComplete="name" value={name} disabled={busy} onChange={e=>setName(e.target.value)} placeholder="Name for your membership"/>
              <small>Visible to Fluxora admins. This won’t change your public profile.</small>
            </label>
            <label className={s.field}>Personal access code (optional)
              <input type="password" autoComplete="new-password" minLength={4} pattern="[A-Za-z0-9]{4,32}" maxLength={32} value={custom} disabled={busy} onChange={e=>setCustom(e.target.value)}/>
              <small>Use 4–32 letters or digits only. Don’t reuse a password. {result.existing?"Leave blank to keep your code. Replacing it signs out legacy Canvas sessions.":"Leave blank to generate one."}</small>
            </label>
          </>}
          {error && <p role="alert" className={s.error}>{error}</p>}
          <button className={s.primary} disabled={!ready||busy}><TicketCheck size={18}/>{busy?"Please wait…":result?"Activate membership":linked?"Retry link":"Check code"}</button>
          {(linked || result) && <button className={s.link} type="button" disabled={busy} onClick={clearLink}>Use another code</button>}
        </form>}
        {!linked && !result && !waiting && plans.length>0 && <div className={s.line}>
          <h2>Buy a code with PayMongo</h2><small>Full payment via QR Ph. Your code will appear here.</small>
          <div className={s.stack}>{plans.filter(p=>!query.startsWith("?plan=")||query==="?plan="+p.id).map(p=>
            <button key={p.id} disabled={busy} className={s.secondary} onClick={()=>buy(p.id)}>{p.tier} · {term(p.days)} · ₱{p.cents/100}</button>)}</div>
        </div>}
      </div>}
      <div className={s.stack}><a className={s.link} href="/member">Back to Member</a></div>
    </>}
  </section></main>;
}
