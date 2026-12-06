import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/.lovable/oauth/consent")({
  staticData: { sitemap: false },
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => ({
    authorization_id: typeof search["authorization_id"] === "string" ? search["authorization_id"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Connect an assistant — Diamond Vault" },
      { name: "description", content: "Review and approve an assistant's access to your Diamond Card Vault." },
      { property: "og:title", content: "Connect an assistant — Diamond Vault" },
      { property: "og:description", content: "Review and approve an assistant's access to your Diamond Card Vault." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("This connection request is missing its authorization ID.");
    const { data } = await supabase.auth.getSession();
    const next = location.pathname + location.searchStr;
    if (!data.session) throw redirect({ to: "/auth", search: { next } });
  },
  loader: async ({ location }) => {
    const authorizationId = new URLSearchParams(location.search).get("authorization_id")!;
    const [{ data, error }, { data: userData }] = await Promise.all([
      supabase.auth.oauth.getAuthorizationDetails(authorizationId),
      supabase.auth.getUser(),
    ]);
    if (error) throw error;
    if (data && !("client" in data)) {
      const immediate = redirectTarget(data);
      if (immediate) throw redirect({ href: immediate });
      throw new Error("This connection request has already been handled. Start it again from your assistant.");
    }
    return { details: data, email: userData.user?.email ?? "Your signed-in account" };
  },
  component: Consent,
  errorComponent: ({ error }) => (
    <main className="grid min-h-screen place-items-center bg-background grid-bg px-5 text-foreground">
      <section className="w-full max-w-[430px] rounded-[10px] border border-border bg-surface p-5">
        <p className="label-mono">Connection request</p>
        <h1 className="mt-2 text-xl font-semibold">This authorization couldn't load</h1>
        <p className="mt-3 text-sm text-muted-foreground">{error instanceof Error ? error.message : String(error)}</p>
        <p className="mt-4 text-sm text-muted-foreground">Return to your assistant and start the connection again.</p>
      </section>
    </main>
  ),
});

function redirectTarget(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const target = record["redirect_url"] ?? record["redirect_to"];
  return typeof target === "string" && target ? target : null;
}

function scopeLabels(details: unknown): string[] {
  const record = (details ?? {}) as Record<string, unknown>;
  const raw = record["granted_scope"] ?? record["scope"];
  const scopes = typeof raw === "string" ? raw.split(/\s+/).filter(Boolean) : [];
  if (!scopes.length) return ["Share your basic account identity"];
  return scopes.map((scope) => {
    if (scope === "openid") return "Confirm your account identity";
    if (scope === "profile") return "Share your basic profile";
    if (scope === "email") return "Share your email address";
    return `Additional permission requested: ${scope}`;
  });
}

function Consent() {
  const { details, email } = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const client = details?.client as { name?: string; redirect_uri?: string; uri?: string } | null | undefined;
  const clientName = client?.name ?? "this assistant";
  const redirectUri = client?.redirect_uri ?? client?.uri;

  async function decide(approve: boolean) {
    setBusy(true);
    setError(null);
    const { data, error: decisionError } = approve
      ? await supabase.auth.oauth.approveAuthorization(authorization_id)
      : await supabase.auth.oauth.denyAuthorization(authorization_id);
    if (decisionError) {
      setBusy(false);
      setError(decisionError.message);
      return;
    }
    const target = redirectTarget(data);
    if (!target) {
      setBusy(false);
      setError("The authorization server did not return a destination. Start the connection again.");
      return;
    }
    window.location.href = target;
  }

  return (
    <main className="min-h-screen bg-background grid-bg px-5 py-8 text-foreground">
      <section className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-[430px] flex-col justify-center animate-rise">
        <p className="label-mono">Diamond Vault // agent access</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Connect {clientName} to Diamond Vault</h1>
        <p className="mt-3 text-sm text-muted-foreground">This lets {clientName} use this app as you.</p>

        <div className="mt-6 space-y-4 rounded-[10px] border border-border bg-surface p-4">
          <div>
            <p className="label-mono">Signed in as</p>
            <p className="mt-1 break-words text-sm">{email}</p>
          </div>
          {redirectUri && (
            <div>
              <p className="label-mono">Assistant return address</p>
              <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">{redirectUri}</p>
            </div>
          )}
          <div>
            <p className="label-mono">Requested identity access</p>
            <ul className="mt-2 space-y-2 text-sm">
              {scopeLabels(details).map((label) => <li key={label}>• {label}</li>)}
            </ul>
          </div>
          <div>
            <p className="label-mono">Vault capabilities</p>
            <p className="mt-2 text-sm text-muted-foreground">Read your collection summary, search your cards and view card details. No changes can be made.</p>
          </div>
          <p className="border-t border-border pt-3 text-xs text-muted-foreground">This does not bypass this app's permissions or backend policies.</p>
        </div>

        {error && <p role="alert" className="mt-4 rounded-[10px] border border-loss px-4 py-3 text-sm text-loss">{error}</p>}
        <button disabled={busy} onClick={() => void decide(true)} className="mt-5 h-12 rounded-[10px] bg-primary font-semibold text-primary-foreground disabled:opacity-60">
          {busy ? "Working…" : "Approve connection"}
        </button>
        <button disabled={busy} onClick={() => void decide(false)} className="mt-2 h-12 rounded-[10px] border border-border bg-surface text-sm font-semibold disabled:opacity-60">
          Cancel connection
        </button>
      </section>
    </main>
  );
}
