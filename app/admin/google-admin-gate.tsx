"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Workspace, { Access } from "./workspace";
import { getSession, isSupabaseConfigured, type SupabaseSession } from "../lib/supabase";
import styles from "./admin.module.css";

const SESSION_KEY = "fluxora-supabase-session";

function getConfig() {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") || "",
    key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "",
  };
}

async function consumeGoogleOAuthRedirect(): Promise<{ session: SupabaseSession | null; error: string }> {
  if (typeof window === "undefined" || !window.location.hash) return { session: null, error: "" };

  const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const oauthError = params.get("error_description") || params.get("error") || "";
  const accessToken = params.get("access_token") || "";
  const refreshToken = params.get("refresh_token") || "";
  const expiresIn = Number(params.get("expires_in") || 3600);
  const tokenType = params.get("token_type") || "bearer";

  if (oauthError) {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    return { session: null, error: oauthError };
  }

  if (!accessToken) return { session: null, error: "" };

  const { url, key } = getConfig();
  if (!url || !key) return { session: null, error: "Supabase environment variables are missing." };

  const response = await fetch(`${url}/auth/v1/user`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    return {
      session: null,
      error: "Google sign-in completed, but the Supabase user session could not be loaded.",
    };
  }

  const user = await response.json();
  const session: SupabaseSession = {
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_in: expiresIn,
    expires_at: Math.floor(Date.now() / 1000) + expiresIn,
    token_type: tokenType,
    user: {
      id: String(user.id || ""),
      email: String(user.email || ""),
    },
  };

  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  return { session, error: "" };
}

export default function GoogleAdminGate({
  children,
  workspace = false,
}: {
  children?: ReactNode;
  workspace?: boolean;
}) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<SupabaseSession | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      if (!isSupabaseConfigured()) {
        if (!cancelled) setReady(true);
        return;
      }

      const oauth = await consumeGoogleOAuthRedirect();
      if (cancelled) return;
      if (oauth.error) setError(oauth.error);
      if (oauth.session) {
        setSession(oauth.session);
        setReady(true);
        return;
      }

      const existing = await getSession();
      if (cancelled) return;
      setSession(existing);
      setReady(true);
    }

    initialize().catch((cause) => {
      if (!cancelled) {
        setError(cause instanceof Error ? cause.message : "Could not initialize Google sign-in.");
        setReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  function loginWithGoogle() {
    const { url } = getConfig();
    if (!url) {
      setError("Supabase is not configured.");
      return;
    }

    const authorize = new URL(`${url}/auth/v1/authorize`);
    authorize.searchParams.set("provider", "google");
    authorize.searchParams.set("redirect_to", `${window.location.origin}/admin`);
    window.location.assign(authorize.toString());
  }

  if (workspace) {
    if (ready && session) return <Workspace session={session} />;
    return <Access loading={!ready} login={loginWithGoogle} error={error} />;
  }
  if (!ready) {
    return (
      <section className={styles.authState} aria-live="polite" aria-busy="true">
        <div className={styles.emptyState}>
          <span className={styles.kicker}>Protected workspace</span>
          <h1>Checking access</h1>
          <p>Checking your existing Fluxora Admin session…</p>
        </div>
      </section>
    );
  }

  if (session) {
    return children;
  }

  return (
    <section className={styles.authState} aria-labelledby="admin-login-heading">
      <div className={styles.loginCard}>
        <span className={styles.kicker}>Protected workspace</span>
        <h1 id="admin-login-heading">Fluxora Admin</h1>
        <p>
          Sign in with the authorized Google account. Access is still restricted by the existing{" "}
          <code>site_admins</code> table.
        </p>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button className={styles.primaryAction} type="button" onClick={loginWithGoogle}>
          Sign in with Google
        </button>
      </div>
    </section>
  );
}
