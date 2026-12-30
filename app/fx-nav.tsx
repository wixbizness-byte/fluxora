"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  Compass,
  Layers,
  LayoutGrid,
  Menu,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import s from "./fx-nav.module.css";

const paths = [
  ["/tools", "Tools"],
  ["/prompts", "Prompts"],
  ["/start", "Guide"],
  ["/shop", "Shop"],
  ["/pricing", "Pricing"],
  ["/member", "Member"],
];
export function FxNav({
  current,
  action = { href: "/trial", label: "Try for free" },
}: {
  current: string;
  action?: { href: string; label: string };
}) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header
      className={s.header}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className={s.bar}>
        <Link prefetch={false} href="/" className={s.logo}>
          <img alt="" width="34" height="34" src="/fluxora-logo.svg" />
          Fluxora
        </Link>
        <button
          className={s.toggle}
          ref={toggle}
          aria-controls="fx-nav"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav aria-label="Main" id="fx-nav" className={s.links} data-open={open}>
          {paths.map(([href, label]) => (
            <a
              href={href}
              key={href}
              aria-current={current === href ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </a>
          ))}
        </nav>
        <a className={s.trial} href={action.href}>
          {action.label} <ArrowUpRight size={16} />
        </a>
      </div>
    </header>
  );
}
export function CreatorHub({
  children,
  current,
}: {
  children: ReactNode;
  current: string;
}) {
  const links = [
    ["/tools", "Tools", LayoutGrid],
    ["/prompts", "Prompts", Layers],
    ["/prompts/saved", "Saved prompts", Bookmark],
    ["/start?quiz=1", "Find my tool", Compass],
    ["/prompts/submit", "Submit a prompt", Sparkles],
    ["/member", "My account", UserRound],
  ] as const;
  return (
    <div className={s.canvas}>
      <FxNav current={current} />
      <div className={s.shell}>
        <aside className={s.rail}>
          <strong>Creator Hub</strong>
          {links.map(([href, name, Icon]) => (
            <a
              href={href}
              key={name}
              aria-current={current === href ? "page" : undefined}
            >
              <Icon size={18} />
              {name}
            </a>
          ))}
        </aside>
        <div className={s.work}>{children}</div>
      </div>
    </div>
  );
}
