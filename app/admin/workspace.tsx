"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  CreditCard,
  GalleryHorizontalEnd,
  Image as ImageIcon,
  LayoutDashboard,
  ListChecks,
  Link2,
  LogOut,
  Menu,
  PanelLeft,
  PanelsTopLeft,
  ShoppingBag,
  ReceiptText,
  Settings2,
  UsersRound,
  Wrench,
  X,
  CircleHelp,
  Film,
  WalletCards,
  ShieldCheck,
  BookOpenCheck,
  LockKeyhole,
  UserRound,
  ArrowRight,
} from "lucide-react";
import { queryOne, signOut, type SupabaseSession } from "../lib/supabase";
import AdminClient from "./admin-client";
import HomepageContentAdmin from "./homepage-content-admin";
import PricingTierAdminEnhancer from "./pricing-tier-admin-enhancer";
import s from "./workspace.module.css";

const content = [
  ["overview", "Overview", LayoutDashboard],
  ["campaigns", "Campaigns", Film],
  ["gallery", "Gallery", ImageIcon],
  ["tools", "Featured tools", Wrench],
  ["faq", "Homepage FAQ", CircleHelp],
  ["collection_cards", "Collections", GalleryHorizontalEnd],
] as const;
const billing = [
  ["access_plans", "Pricing tiers", CreditCard],
  ["pricing_page_settings", "Pricing settings", Settings2],
  ["pricing_faqs", "Pricing FAQ", BookOpenCheck],
  ["payment_settings", "Payments", WalletCards],
] as const;
const pages = [
  ["/admin/orders", "Orders", ReceiptText],
  ["/admin/shop", "Shop", ShoppingBag],
  ["/admin/tasks", "Community tasks", ListChecks],
  ["/admin/redeem", "Membership links", Link2],
  ["/admin/start", "Onboarding", PanelsTopLeft],
  ["/admin/accounts", "Accounts", UsersRound],
  ["/member", "Member area", UserRound],
] as const;
const sections = [...content, ...billing];
type FrameProps = { section?: string; select?: (id: string) => void; email?: string; children: ReactNode };

function logout() {
  signOut();
  location.replace("/admin");
}

function Frame({ section, select, email, children }: FrameProps) {
  const drawer = useRef<HTMLDialogElement>(null);
  const [compact, setCompact] = useState(false);
  const title = sections.find(([id]) => id === section)?.[1] || "Admin access";
  const buttons = (list: typeof content | typeof billing) =>
    list.map(([key, label, Icon]) => (
      <button
        type="button"
        key={key}
        aria-current={section === key ? "page" : undefined}
        onClick={() => {
          drawer.current?.close();
          select?.(key);
        }}
      >
        <Icon />
        {label}
      </button>
    ));
  const navigation = (
    <nav aria-label="Administration" className={s.navigation}>
      <Link className={s.brand} prefetch={false} href="/">
        Fluxora <span>Admin</span>
      </Link>
      {select ? (
        <>
          <p>Content</p>
          {buttons(content)}
          <p>Pricing & billing</p>
          {buttons(billing)}
        </>
      ) : (
        <>
          <p>Workspace</p>
          <a href="/admin" aria-current="page">
            <LockKeyhole />
            Admin access
          </a>
        </>
      )}
      <p>Management</p>
      {pages.map(([href, label, Icon]) => (
        <a key={href} href={href}>
          <Icon />
          {label}
          <ArrowUpRight />
        </a>
      ))}
      <div className={s.bottom}>
        {email && (
          <button type="button" onClick={logout}>
            <LogOut />
            Sign out
          </button>
        )}
        <Link prefetch={false} href="/" target="_blank" rel="noopener noreferrer">
          <ArrowUpRight />
          View Fluxora
        </Link>
      </div>
    </nav>
  );
  return (
    <div className={s.layout} data-compact={compact}>
      <aside className={s.rail}>{navigation}</aside>
      <dialog
        ref={drawer}
        className={s.drawer}
        aria-label="Menu"
        onClick={(e) => {
          if (e.target === e.currentTarget) drawer.current?.close();
        }}
      >
        <button className={s.close} aria-label="Close menu" onClick={() => drawer.current?.close()}>
          <X />
        </button>
        {navigation}
      </dialog>
      <div className={s.body}>
        <header className={s.top}>
          <button
            type="button"
            aria-label="Toggle sidebar"
            aria-expanded={!compact}
            className={s.toggle}
            onClick={() => setCompact(!compact)}
          >
            <PanelLeft />
          </button>
          <button
            type="button"
            aria-label="Open menu"
            className={s.mobile}
            onClick={() => drawer.current?.showModal()}
          >
            <Menu />
          </button>
          <div className={s.crumb}>
            Admin
            <ChevronRight />
            <strong>{title}</strong>
          </div>
          <Link className={s.phoneBrand} prefetch={false} href="/">
            Fluxora
          </Link>
          {email ? (
            <div className={s.identity}>
              <span title={email}>{email}</span>
              <button type="button" onClick={logout} aria-label="Sign out" title="Sign out">
                <LogOut />
              </button>
            </div>
          ) : (
            <a className={s.user} href="/member">
              <UserRound />
              Member
              <ArrowUpRight />
            </a>
          )}
        </header>
        <main id="workspace" className={s.main} tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}

export function Access({
  loading = false,
  error,
  login,
  denied = false,
}: {
  loading?: boolean;
  error?: string;
  login?: () => void;
  denied?: boolean;
}) {
  return (
    <Frame>
      <div className={s.title}>
        <div>
          <h1>Fluxora Admin</h1>
          <p>Manage site content, pricing and member access.</p>
        </div>
        <Link prefetch={false} href="/" className={s.outline} target="_blank" rel="noopener noreferrer">
          View site <ArrowUpRight />
        </Link>
      </div>
      <section className={s.login}>
        <div className={s.loginForm}>
          <span className={s.shield}>
            <ShieldCheck />
          </span>
          <h2>
            {loading ? "Checking access…" : denied ? "Admin access required" : "Sign in to your workspace"}
          </h2>
          <p>
            {loading
              ? "Verifying your session."
              : denied
                ? "Try a Google account with administrator access."
                : "Use the Google account registered as a Fluxora administrator."}
          </p>
          {error && (
            <p role="alert" className={s.error}>
              {error}
            </p>
          )}
          {!loading && (
            <button className={s.action} onClick={denied ? logout : login}>
              {denied ? "Sign out" : "Sign in with Google"}
              <ArrowRight />
            </button>
          )}
        </div>
        <div className={s.shortcuts}>
          <h2>Quick links</h2>
          {pages.slice(0, 4).map(([href, label, Icon]) => (
            <a key={href} href={href}>
              <Icon />
              {label}
              <ChevronRight />
            </a>
          ))}
        </div>
      </section>
    </Frame>
  );
}

export default function Workspace({ session }: { session: SupabaseSession }) {
  const [verified, setVerified] = useState<boolean>();
  const [failure, setFailure] = useState("");
  const [section, setSection] = useState("overview");
  const [record, setRecord] = useState(0);
  const userId = session.user.id;
  useEffect(() => {
    let current = true;
    queryOne<{ user_id: string }>(
      "site_admins",
      "select=user_id&user_id=eq." + encodeURIComponent(userId),
      true,
    )
      .then((result) => {
        if (current) setVerified(!result.error && result.data?.user_id === userId);
      })
      .catch(() => {
        if (current) {
          setFailure("Couldn’t verify this account. Reload to try again.");
          setVerified(false);
        }
      });
    return () => {
      current = false;
    };
  }, [userId]);
  if (!verified) return <Access loading={verified === undefined} denied error={failure} />;
  function select(next: string, index = 0) {
    setSection(next);
    setRecord(index);
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("workspace")?.focus({ preventScroll: true });
  }
  const pricing = billing.some(([key]) => key === section);
  const inHome = content.slice(0, 5).some(([key]) => key === section);
  return (
    <Frame section={section} select={select} email={session.user.email || "Administrator"}>
      <div className={s.title}>
        <div>
          <h1>
            {section === "overview" ? "Content overview" : sections.find(([key]) => key === section)?.[1]}
          </h1>
          {section === "overview" && <p>Manage the campaigns, examples and tools on your homepage.</p>}
        </div>
        <Link
          prefetch={false}
          className={s.outline}
          target="_blank"
          rel="noopener noreferrer"
          href={pricing ? "/pricing" : "/"}
        >
          {pricing ? "Preview pricing" : "Preview homepage"} <ArrowUpRight />
        </Link>
      </div>
      <div hidden={!inHome}>
        <HomepageContentAdmin section={section} record={record} select={select} />
      </div>
      <div hidden={inHome}>
        <AdminClient activeTable={inHome ? "collection_cards" : section} />
      </div>
      <PricingTierAdminEnhancer />
    </Frame>
  );
}
