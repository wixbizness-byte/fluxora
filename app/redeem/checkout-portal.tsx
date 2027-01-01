"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { request } from "./api";
import Redeem from "./redeem";
import s from "./flow.module.css";

type Account = Omit<ComponentProps<typeof Redeem>, "query">;

export default function CheckoutPortal({query}:{query:string}) {
  const [account,setAccount] = useState<Account>();
  const [failed,setFailed] = useState(false);
  useEffect(()=>{
    let current=true;
    request<Account>("portal").then(data=>{if(current) setAccount(data);})
      .catch(()=>{if(current) setFailed(true);});
    return ()=>{current=false;};
  },[]);
  if (account) return <Redeem {...account} query={query}/>;
  return <main className={s.screen}><section className={s.card}>
    {failed ? <><h1>Couldn’t load your purchase</h1>
      <p>Check your membership before making another payment.</p>
      <div className={s.stack}><button className={s.primary} onClick={()=>location.reload()}>Try again</button>
      <a className={s.link} href="/member">Go to Member</a></div></> :
    <p role="status">Checking your purchase…</p>}
  </section></main>;
}
