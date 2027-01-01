"use client";
import { useState, type FormEvent } from "react";


import { request } from "../../redeem/api";
import s from "../../redeem/flow.module.css";

export type Row = {id:string;max_uses:number;uses_count:number;tier:string;days:number|null;recipient:string|null;issued_by:string;suffix:string;redeemed_name:string|null;redeemed_by:string|null;revoked_at:string|null;claim_by:string|null;created_at:string};

type Receipt = {buyer_name:string|null;email:string;redeemed_at:string};

function LinkRow({row,onClose,refresh}:{row:Row;onClose:()=>void;refresh:()=>Promise<void>}) {

  const [busy,setBusy] = useState(false);
  const [editing,setEditing] = useState(false);
  const [message,setMessage] = useState("");
  const [link,setLink] = useState("");
  const [receipts,setReceipts] = useState<Receipt[]>();
  const remaining = row.max_uses-row.uses_count;
  const [loadedAt] = useState(()=>Date.now());
  const expired = Boolean(row.claim_by && Date.parse(row.claim_by)<=loadedAt);
  const state = row.revoked_at?"Revoked":expired?"Expired":!remaining?"Limit reached":row.uses_count?"Active":"Unused";
  const manual = row.issued_by!=="PayMongo";
  const available = manual && !row.revoked_at && !expired;

  async function run(action:()=>Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try { await action(); }
    catch { setMessage("Couldn’t confirm the change. Refresh and check again."); }
    finally { setBusy(false); }
  }
  function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = Number(new FormData(event.currentTarget).get("limit"));
    void run(async()=>{
      if (await request<boolean>("limit",{id:row.id,previous:row.max_uses,next})) {
        setEditing(false);
        setMessage("Limit saved.");
        onClose();
      } else setMessage("Couldn’t save. Check the latest usage and try again.");
      void refresh();
    });
  }
  function cancel() {
    if (!confirm("Revoke all remaining uses of …"+row.suffix+"? Existing memberships will stay active.")) return;
    void run(async()=>{
      if (await request<boolean>("revoke",{id:row.id})) {
        setLink("");
        setMessage("Link revoked.");
        onClose();
      } else setMessage("Link no longer available.");
      void refresh();
    });
  }
  function loadMore() {
    void run(async()=>{
      const batch = await request<Receipt[] | null>("buyers",{id:row.id,offset:receipts?.length||0});
      if (!batch) setMessage("Couldn’t load activations.");
      else setReceipts([...(receipts||[]),...batch]);
    });
  }
  return <article className={s.line}>
    <div className={s.row}><strong>{row.tier} · {row.days?row.days+"d":"Lifetime"}</strong><span>{state}</span></div>
    <small>…{row.suffix} · {manual?"Manual":"PayMongo"} · {new Date(row.created_at).toLocaleDateString("en-PH",{timeZone:"Asia/Manila"})}</small>
    {row.max_uses===1 && <small>{[row.redeemed_name,row.redeemed_by||row.recipient||"Any Gmail address"].filter(Boolean).join(" · ")}</small>}
    <div style={{margin:"10px 0"}}>
      <strong>{row.uses_count} of {row.max_uses} used</strong>
      {!row.revoked_at && !expired && <span> · {remaining} remaining</span>}
      <progress aria-label="Activations" max={row.max_uses} value={row.uses_count}
        style={{display:"block",width:"100%",height:8,marginTop:6,accentColor:"var(--violet)"}}/>
    </div>
    <div className={s.row}>
      {available && remaining>0 && <button className={s.link} disabled={busy} onClick={()=>link ? setLink("") : run(async()=>{
        const result = await request<{link?:string;error?:string}>("retrieve",{id:row.id});
        if (result.link) setLink(result.link);
        else setMessage(result.error||"Link unavailable.");
      })}>{link?"Hide link":"Show link"}</button>}
      {available && !row.recipient && <button className={s.link} disabled={busy} onClick={()=>setEditing(!editing)}>{editing?"Cancel":"Edit limit"}</button>}
      {row.uses_count>0 && row.max_uses>1 && <button className={s.link} disabled={busy} onClick={()=>receipts?setReceipts(undefined):loadMore()}>{receipts?"Hide buyers":"View buyers"}</button>}
      {available && remaining>0 && <button className={s.link} disabled={busy} onClick={cancel}>Revoke</button>}
    </div>
    {available && remaining>0 && link && <div className={s.box}>
      <small style={{userSelect:"all"}}>{link}</small>
      <button className={s.secondary} onClick={async()=>{
        try { await navigator.clipboard.writeText(link);setMessage("Copied."); }
        catch { setMessage("Select and copy the link above."); }
      }}>Copy redeem link</button>
    </div>}
    {available && editing && <form className={s.box} onSubmit={save}>
      <label className={s.field}>Total uses allowed
        <input required type="number" name="limit" defaultValue={row.max_uses} min={Math.max(1,row.uses_count)} max={2147483647}/>
        <small>Includes the {row.uses_count} already used. Raising the limit reopens a full link.</small>
      </label>
      <button className={s.primary} disabled={busy}>Save limit</button>
    </form>}
    {receipts && <div className={s.box}>
      {receipts.map(item=><div key={item.email}>
        <strong>{item.buyer_name||"Member"}</strong>
        <small>{item.email} · {new Date(item.redeemed_at).toLocaleDateString("en-PH",{timeZone:"Asia/Manila"})}</small>
      </div>)}
      {receipts.length<row.uses_count && <button className={s.link} disabled={busy} onClick={loadMore}>More buyers</button>}
    </div>}
    {message && <p role="status">{message}</p>}
  </article>;
}

export default function Manager({rows,failed,refresh}:{rows:Row[];failed:boolean;refresh:()=>Promise<void>}) {

  const [limit,setLimit] = useState("1");
  const [tier,setTier] = useState("Premium");
  const [lifetime,setLifetime] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [created,setCreated] = useState<{id:string;maxUses:number;canRetrieve:boolean;code:string;link:string;tier:string;days:number|null;recipient:string}>();
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await request<NonNullable<typeof created> | {error:string}>("issue",Object.fromEntries(new FormData(event.currentTarget)));
      if ("code" in result) { setCreated(result); void refresh(); }
      else setMessage(result.error||"Could not create code.");
    } catch { setMessage("Please check recent codes before retrying."); }
    finally { setBusy(false); }
  }
  async function copy(text:string) {
    try { await navigator.clipboard.writeText(text);setMessage("Copied."); }
    catch { setMessage("Select and copy the text above."); }
  }
  return <main className={s.screen}><section className={s.card}>
    <a href="/member" className={s.brand}>Fluxora <span className={s.pill}>Admin</span></a>
    <h1>Membership links</h1>
    <p>After confirming payment, share the link privately. Each membership starts when the buyer activates it.</p>
    {created ? <div className={s.stack}>
      <div className={s.box}>
        <strong>{created.tier} · {created.days ? created.days+(created.days===1?" day":" days") : "Lifetime"}</strong>
        <small>{created.recipient || (created.maxUses===1?"Single use":created.maxUses+" uses · Once per Gmail address")}</small>
        <p>{created.canRetrieve?"You can copy this link again under Recent links.":"Save a copy now. This link is only shown once."}</p>
        <small style={{userSelect:"all"}}>{created.link}</small>
      </div>
      <button className={s.primary} onClick={()=>copy(created.link)}>Copy redeem link</button>
      <details><summary>Need a separate purchase code?</summary>
        <div className={s.code}>{created.code}</div>
        <button className={s.secondary} onClick={()=>copy(created.code)}>Copy code</button>
      </details>
      <button className={s.link} onClick={()=>{setCreated(undefined);setMessage("");setLifetime(false);setLimit("1");}}>Create another</button>
    </div> : <form className={s.stack} onSubmit={submit}>
      <label className={s.field}>Plan<select name="tier" value={tier} onChange={e=>{setTier(e.target.value);setLifetime(false);}}>
        <option>Tool</option><option>Premium</option><option>Creator</option></select></label>
      {!lifetime && <label className={s.field}>Membership length in days<input type="number" name="days" min={1} max={3650} defaultValue={30} required/></label>}
      {tier!=="Tool" && <label><input type="checkbox" name="lifetime" checked={lifetime} onChange={e=>setLifetime(e.target.checked)}/> Lifetime access</label>}
      <label className={s.field}>Number of uses
        <input name="maxUses" type="number" required min={1} max={2147483647} value={limit} onChange={e=>setLimit(e.target.value)}/>
        <small>{Number(limit)>1?"Share this link with up to "+limit+" buyers. Each Gmail address can activate once. Anyone with the link can claim a spot without signing in.":"Choose 1 for a single buyer or more to share one link."}</small>
      </label>
      {Number(limit)<=1 && <label className={s.field}>Buyer’s Gmail address (optional)<input type="email" name="recipient" maxLength={74} placeholder="buyer@gmail.com"/>
        <small>Leave blank for any Gmail address. The buyer enters it without signing in. Share the link privately.</small></label>}
      <label className={s.field}>Redeem within<select name="valid" defaultValue="30"><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option><option value="0">No deadline</option></select></label>
      <button className={s.primary} disabled={busy}>{busy?"Please wait…":Number(limit)>1?"Create shared link":"Create single-use link"}</button>
    </form>}
    <div className={s.stack}>
      <p role="status">{message}</p>
      <div className={s.row}><h2>Recent links</h2><button className={s.link} onClick={refresh}>Refresh</button></div>
      {failed ? <p>Couldn’t load recent codes. <button className={s.link} onClick={refresh}>Retry</button></p> : !rows.length && <p>No links issued yet.</p>}
      {rows.map(row=><LinkRow refresh={refresh} key={row.id} row={row} onClose={()=>{
        if (created?.id===row.id) setCreated(undefined);
      }}/>)}
    </div>
  </section></main>;
}
