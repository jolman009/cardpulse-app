import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { oauthReturnPath } from "@/lib/oauth-return-path";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>) =>
    typeof search["next"] === "string" ? { next: search["next"] } : {},
  head: () => ({
    meta: [
      { title: "Sign in — CardPulse" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Sign in to your CardPulse sports card collection." },
      { property: "og:title", content: "Sign in — CardPulse" },
      { property: "og:description", content: "Access your sports card vault." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { next: requestedNext = "" } = Route.useSearch();
  const hasReturnPath = requestedNext.length > 0;
  const next = hasReturnPath ? oauthReturnPath(requestedNext) : "/home";
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: next });
      } else {
        const emailRedirectTo = hasReturnPath ? new URL(next, window.location.origin).href : window.location.origin;
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo },
        });
        if (error) throw error;
        if (data.session) navigate({ to: next });
        else toast.success("Check your email to confirm your account.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    const redirect_uri = next.startsWith("/.lovable/oauth/consent")
      ? new URL(next, window.location.origin).href
      : window.location.origin;
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri });
    if (r.error) { toast.error("Google sign-in failed"); return; }
    if (r.redirected) return;
    navigate({ to: next });
  }

  const field = "h-12 w-full rounded-[10px] border border-border bg-surface px-4 text-sm outline-none focus:border-primary";

  return (
    <div className="min-h-screen bg-background grid-bg text-foreground">
      <div className="mx-auto flex min-h-screen max-w-[430px] flex-col justify-center px-5 animate-rise">
        <Link to="/" className="mb-6 inline-flex min-h-11 items-center self-start text-sm font-semibold text-primary">
          ← Back to home
        </Link>
        <p className="label-mono">{mode === "in" ? "CardPulse // Access vault" : "CardPulse // Create vault"}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{mode === "in" ? "Welcome back" : "Start your collection"}</h1>
        <button onClick={google} className="mt-6 h-12 rounded-[10px] border border-border bg-surface text-sm font-semibold">
          Continue with Google
        </button>
        <div className="my-4 flex items-center gap-3 label-mono"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
        <form onSubmit={submit} className="space-y-3">
          <input className={field} type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={field} type="password" required minLength={6} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button disabled={busy} className="h-12 w-full rounded-[10px] bg-primary font-semibold text-primary-foreground disabled:opacity-60">
            {busy ? "…" : mode === "in" ? "Sign in" : "Create account"}
          </button>
        </form>
        <button onClick={() => setMode(mode === "in" ? "up" : "in")} className="mt-4 text-sm text-muted-foreground">
          {mode === "in" ? "New here? Create an account" : "Have an account? Sign in"}
        </button>
      </div>
    </div>
  );
}
