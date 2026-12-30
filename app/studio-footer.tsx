import { ArrowUpRight } from "lucide-react";
import s from "./studio-footer.module.css";

export function StudioFooter() {
  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <a className={s.logo} href="/">
          <img alt="" src="/fluxora-logo.svg" width="36" height="36" />
          Fluxora
        </a>
        <nav aria-label="Create">
          <strong>Create</strong>
          <a href="/tools">Tools</a>
          <a href="/prompts">Prompts</a>
          <a href="/start">Guide</a>
          <a href="/shop">Shop</a>
        </nav>
        <nav aria-label="Account">
          <strong>Account</strong>
          <a href="/member">Member</a>
          <a href="/pricing">Pricing</a>
          <a href="/refer">Refer &amp; earn</a>
          <a href="/redeem">Redeem</a>
        </nav>
        <nav aria-label="Connect">
          <strong>Connect</strong>
          <a
            href="https://www.facebook.com/fluxora01"
            target="_blank"
            rel="noopener noreferrer"
          >
            Facebook <ArrowUpRight size={14} />
          </a>
          <a
            href="https://www.tiktok.com/@luiswixz?_r=1"
            target="_blank"
            rel="noopener noreferrer"
          >
            TikTok <ArrowUpRight size={14} />
          </a>
          <a href="mailto:wixbizness@gmail.com">
            Email us <ArrowUpRight size={14} />
          </a>
        </nav>
      </div>
    </footer>
  );
}
