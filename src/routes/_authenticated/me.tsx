import { createFileRoute, useNavigate, useRouteContext } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { AppShell, Panel, TopBar } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/me")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Account — Diamond Vault" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Manage your Diamond Vault account." },
      { property: "og:title", content: "Account — Diamond Vault" },
      { property: "og:description", content: "Your Diamond Vault account settings." },
    ],
  }),
  component: Me,
});

function Me() {
  const { user } = useRouteContext({ from: "/_authenticated" });
  const qc = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <AppShell header={<TopBar left="Me // account" />}>
      <div className="space-y-3 px-4 pt-5 animate-rise">
        <Panel>
          <div className="label-mono">Signed in as</div>
          <div className="mt-1 truncate text-sm font-semibold">{user.email}</div>
        </Panel>
        <Panel>
          <div className="label-mono">About values</div>
          <p className="mt-2 text-xs text-muted-foreground">
            Values are AI estimates from general market knowledge, not live sold listings. "Authenticated" status is only
            shown when confirmed by a trusted grading source.
          </p>
        </Panel>
        <button onClick={signOut} className="h-12 w-full rounded-[10px] border border-border bg-surface text-sm font-semibold">
          Sign out
        </button>
      </div>
    </AppShell>
  );
}
