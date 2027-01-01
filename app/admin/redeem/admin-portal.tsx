"use client";

import Link from "next/link";

import { useCallback, useEffect, useRef, useState } from "react";
import { loginUrl, request } from "../../redeem/api";
import s from "../../redeem/flow.module.css";
import Manager, { type Row } from "./manager";

type Result = {state:"ready";rows:Row[];failed:boolean} | {state:"login"|"forbidden"|"error"};

export default function AdminPortal() {
  const [portal,setPortal] = useState<Result>();
  const sequence = useRef(0);
  const refresh = useCallback(async()=>{
    const id=++sequence.current;
    try {
      const data=await request<Result>("admin");
      if (id===sequence.current) setPortal(data);
    } catch {
      if (id===sequence.current) setPortal(previous=>previous?.state==="ready"
        ? {...previous,failed:true,rows:[]} : {state:"error"});
    }
  },[]);
  useEffect(()=>{
    const initial = requestAnimationFrame(()=>{void refresh();});
    return ()=>cancelAnimationFrame(initial);
  },[refresh]);
  if (portal?.state==="ready") return <Manager rows={portal.rows} failed={portal.failed} refresh={refresh}/>;
  return <main className={s.screen}><section className={s.card}>
    <Link prefetch={false} href="/" className={s.brand}>Fluxora</Link>
    <h1>Membership links</h1>
    {!portal ? <p role="status">Checking admin access…</p> :
    <div className={s.stack}>
      {portal.state==="login" ? <>
        <p>Sign in with your Fluxora admin account to create and manage membership links.</p>
        <a className={s.primary} href={loginUrl("/admin")}>Continue with Google</a>
      </> : portal.state==="forbidden" ?
        <form action="/prompts/logout?returnTo=/admin/redeem" method="post" className={s.stack}>
          <p>This account doesn’t have admin access.</p><button className={s.secondary}>Switch account</button>
        </form> : <>
          <p role="alert">Couldn’t verify admin access.</p>
          <button className={s.primary} onClick={refresh}>Try again</button>
        </>}
      <a className={s.link} href="/member">Back to Member</a>
    </div>}
  </section></main>;
}
