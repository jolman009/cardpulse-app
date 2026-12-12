import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-provider";

export const Route = createFileRoute("/connect")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Connect your assistant — CardPulse" },
      { name: "description", content: "Connect ChatGPT, Claude, Claude Code or another MCP assistant to CardPulse, and refresh your connection after updates." },
      { property: "og:title", content: "Connect your assistant — CardPulse" },
      { property: "og:description", content: "Step-by-step instructions to connect your AI assistant to CardPulse." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ConnectPage,
});

function ClientSteps({ name, children }: { name: string; children: ReactNode }) {
  return (
    <details className="rounded-[10px] border border-border bg-surface p-4 sm:p-5">
      <summary className="cursor-pointer text-base font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-primary">{name}</summary>
      <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-6 text-muted-foreground [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4">{children}</ol>
    </details>
  );
}

function CopyValue({ value, label }: { value: string; label: string }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Copied!");
    } catch {
      setStatus("Copy unavailable. Select and copy the text above.");
    }
  }
  return (
    <div className="mt-3">
      <code className="block select-text whitespace-pre-wrap break-all rounded-md border border-border bg-background p-4 font-mono text-sm text-foreground">{value || "Loading this app’s URL…"}</code>
      <button type="button" disabled={!value} onClick={copy} className="mt-3 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">{label}</button>
      <p role="status" className="mt-2 text-xs text-muted-foreground">{status}</p>
    </div>
  );
}

function ConnectPage() {
  const [mcpUrl, setMcpUrl] = useState("");
  useEffect(() => { setMcpUrl(new URL("/mcp", window.location.origin).toString()); }, []);
  const appName = "CardPulse";
  const baseSlug = appName.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 63).replace(/-+$/g, "") || "lovable-app";
  const reserved = ["workspace", "computer-use", "claude-in-chrome", "claude-preview", "claude-browser"];
  const slug = reserved.includes(baseSlug) ? `${baseSlug.slice(0, 59)}-app` : baseSlug;
  const command = mcpUrl ? `claude mcp add --scope user --transport http ${slug} '${mcpUrl.replace(/'/g, "'\\''")}'` : "";
  const claudeLink = `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent(appName)}&connectorUrl=${encodeURIComponent(mcpUrl)}`;

  return (
    <main className="min-h-screen bg-background grid-bg px-5 py-8 text-foreground">
      <div className="mx-auto max-w-[720px]">
        <header className="flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary">← Back to home</Link>
          <ThemeToggle />
        </header>
        <p className="label-mono mt-10 text-pulse">CardPulse // Agent connections</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Connect your assistant</h1>
        <p className="mt-4 leading-7 text-muted-foreground">Let your assistant read your Vault’s cards and collection summary, including AI estimates, with your CardPulse account’s permissions.</p>

        <section aria-labelledby="server-url" className="mt-8 rounded-[10px] border border-pulse/40 bg-surface p-5">
          <h2 id="server-url" className="text-xl font-semibold">1. Your MCP server URL</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Copy this URL into your assistant. It matches the site you’re viewing; open this guide on your published app when connecting for everyday use.</p>
          <CopyValue value={mcpUrl} label="Copy MCP URL" />
        </section>

        <section aria-labelledby="connect-steps" className="mt-10">
          <h2 id="connect-steps" className="text-2xl font-semibold">2. Connect</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Choose your assistant below. Complete any sign-in and authorization prompts with your CardPulse account.</p>
          <div className="mt-4 space-y-3">
            <ClientSteps name="ChatGPT">
              <li>Open <a href="https://chatgpt.com/#settings/Connectors/Advanced" target="_blank" rel="noopener noreferrer">ChatGPT’s Apps settings</a> and enable Developer mode. Read its risk notice. If the option is unavailable, ask your ChatGPT admin to enable it.</li>
              <li>Open the <a href="https://chatgpt.com/plugins#settings/Connectors?create-connector=true&redirectAfter=%2Fplugins" target="_blank" rel="noopener noreferrer">New plugin dialog</a>.</li>
              <li>Enter <strong>CardPulse</strong> as the name and paste the MCP URL above into the URL field.</li>
              <li>Review the details, check <strong>“I understand and want to continue”</strong>, then click <strong>Create</strong>. ChatGPT shows this warning for every custom MCP server, not just CardPulse. Finish sign-in and authorization if prompted.</li>
              <li>Enable CardPulse from the chat composer, then ask ChatGPT to use CardPulse.</li>
            </ClientSteps>
            <ClientSteps name="Claude">
              <li>{mcpUrl ? <a href={claudeLink} target="_blank" rel="noopener noreferrer">Open Claude’s prefilled CardPulse connector</a> : "The prefilled Claude link will appear when this app’s URL loads."}</li>
              <li>Review the name and URL, then click <strong>Add</strong>. Complete sign-in and authorization if prompted.</li>
              <li>If the prefilled form does not open, open Claude’s Connectors page, choose <strong>Add custom connector</strong>, name it <strong>CardPulse</strong>, and paste the MCP URL above.</li>
              <li>Enable CardPulse from the chat composer, then ask Claude to use CardPulse.</li>
            </ClientSteps>
            <ClientSteps name="Claude Code">
              <li>Copy this command and run it in a terminal. It adds CardPulse for your user, so it works from any directory.<CopyValue value={command} label="Copy install command" /></li>
              <li>Start Claude Code and run <code>/mcp</code> to confirm CardPulse is connected. Use that menu to sign in when prompted; CardPulse’s tools are protected.</li>
              <li>Ask Claude Code to use CardPulse.</li>
            </ClientSteps>
            <ClientSteps name="Other MCP clients">
              <li>Open your assistant’s MCP server or custom connector settings.</li>
              <li>Create a remote MCP server connection.</li>
              <li>Name it <strong>CardPulse</strong> and paste the MCP URL above.</li>
              <li>Finish any sign-in or authorization prompts.</li>
              <li>Enable the connection, then ask your assistant to use CardPulse.</li>
            </ClientSteps>
          </div>
        </section>

        <section aria-labelledby="refresh-steps" className="mt-10 pb-10">
          <h2 id="refresh-steps" className="text-2xl font-semibold">3. Refresh after the app changes</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Assistants remember the tools available when they connect. After CardPulse publishes changes, refresh your connection to load the latest tools.</p>
          <div className="mt-4 space-y-3">
            <ClientSteps name="ChatGPT">
              <li>Open ChatGPT’s <a href="https://chatgpt.com/plugins" target="_blank" rel="noopener noreferrer">Plugins page</a> and select CardPulse.</li>
              <li>Scroll to <strong>Information</strong> and click <strong>Refresh</strong>.</li>
              <li>If the URL changed, delete CardPulse from Plugins and repeat the connect steps with the latest URL. ChatGPT cannot update an existing app’s URL.</li>
              <li>Start a new chat and ask ChatGPT to use CardPulse.</li>
            </ClientSteps>
            <ClientSteps name="Claude">
              <li>Open <a href="https://claude.ai/customize/connectors" target="_blank" rel="noopener noreferrer">Claude’s Connectors page</a> and select CardPulse.</li>
              <li>Refresh or update the connector’s tools.</li>
              <li>If the URL changed, remove the connector and repeat the connect steps with the latest URL. Claude cannot update an existing connector’s URL.</li>
              <li>Ask Claude to use CardPulse.</li>
            </ClientSteps>
            <ClientSteps name="Claude Code">
              <li>Start a new Claude Code session. It loads the latest tools when it connects.</li>
              <li>If the URL changed, run <code className="break-all">claude mcp remove {slug}</code>, then run the install command above again with the latest URL.</li>
              <li>Ask Claude Code to use CardPulse.</li>
            </ClientSteps>
            <ClientSteps name="Other MCP clients">
              <li>Open the client’s MCP server or connector settings.</li>
              <li>Select your CardPulse connection.</li>
              <li>Refresh the tool list, reload the server, or reconnect it.</li>
              <li>If the URL changed, paste the latest URL from above.</li>
              <li>Start a new chat or session and ask your assistant to use CardPulse.</li>
            </ClientSteps>
          </div>
        </section>
      </div>
    </main>
  );
}