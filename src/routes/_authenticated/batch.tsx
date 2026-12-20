import { createFileRoute, Link, useNavigate, useRouteContext } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell, Panel, TopBar } from "@/components/app-shell";
import { CameraCapture } from "@/components/camera-capture";
import { PhotoCropper } from "@/components/photo-cropper";
import { identifyCard, type Identified } from "@/lib/ai.functions";
import { prepareIdentificationPhotos } from "@/lib/ai-photo";
import { saveCardValue } from "@/lib/card-value";
import { fileToDataUrl, uploadPhoto, usd } from "@/lib/cards";
import { addSavedCardToSportContainer } from "@/lib/containers";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/batch")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Mail Day batch scan — CardPulse" },
      { name: "description", content: "Scan a stack of sports cards in one session and add them all to your vault." },
      { property: "og:title", content: "Mail Day batch scan — CardPulse" },
      { property: "og:description", content: "Rapid multi-card scanning for collectors." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Batch,
});

type Item = {
  id: string;
  front: string;
  back: string | null;
  status: "queued" | "reading" | "done" | "error";
  result?: Identified;
  error?: string | undefined;
};

function Batch() {
  const { user } = useRouteContext({ from: "/_authenticated" });
  const navigate = useNavigate();
  const qc = useQueryClient();
  const identify = useServerFn(identifyCard);
  const [items, setItems] = useState<Item[]>([]);
  const [cam, setCam] = useState<{ side: "front" | "back"; target?: string } | null>(null);
  const [crop, setCrop] = useState<{ src: string; side: "front" | "back"; target?: string } | null>(null);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const patch = (id: string, p: Partial<Item>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));

  function placePhoto(url: string, side: "front" | "back", target?: string) {
    if (side === "back" && target) patch(target, { back: url });
    else setItems((xs) => [...xs, { id: crypto.randomUUID(), front: url, back: null, status: "queued" }]);
  }

  async function identifyAll() {
    setRunning(true);
    for (const it of items.filter((x) => x.status === "queued" || x.status === "error")) {
      patch(it.id, { status: "reading", error: undefined });
      try {
        const photos = await prepareIdentificationPhotos(it.front, it.back);
        const r = await identify({ data: { ...photos, variations: false } });
        patch(it.id, { status: "done", result: r });
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Identification failed";
        patch(it.id, { status: "error", error: msg });
        if (/credits|too many|denied|403/i.test(msg)) { toast.error(msg); break; }
      }
    }
    setRunning(false);
  }

  async function saveAll() {
    const ready = items.filter((x) => x.status === "done" && x.result?.player);
    if (!ready.length) return;
    setSaving(true);
    let saved = 0;
    let valued = 0;
    let unvalued = 0;
    let filed = 0;
    const filingWarnings = new Set<string>();
    try {
      for (const it of ready) {
        const { confidence: _c, variations: _v, estimated_value: aiValue, value_note: aiNote, ...r } = it.result!;
        const front_path = await uploadPhoto(user.id, it.front, "front");
        const back_path = it.back ? await uploadPhoto(user.id, it.back, "back") : null;
        const graded = !!r.grading_company && !!r.grade;
        const { data, error } = await supabase
          .from("cards")
          .insert({ ...r, player: r.player!, front_path, back_path, verification: graded ? "graded" : "unverified" })
          .select()
          .single();
        if (error) throw error;
        // The value, its note and its first history entry save together or not at all.
        let hasValue = false;
        if (aiValue != null) {
          try {
            await saveCardValue(supabase, data.id, aiValue, "ai_estimate", aiNote ?? null);
            hasValue = true;
          } catch {
            unvalued++;
          }
        }
        const filing = await addSavedCardToSportContainer(data);
        if (filing.containerName) filed++;
        if (filing.warning) filingWarnings.add(filing.warning);
        setItems((xs) => xs.filter((x) => x.id !== it.id));
        saved++;
        if (hasValue) valued++;
      }
      if (saved > 0) window.gtag?.("event", "save_card", { method: "batch", cards: saved, cards_with_value: valued, has_value: valued > 0 });
      toast.success(`Added ${saved} card${saved === 1 ? "" : "s"} to vault${filed ? ` · ${filed} filed by sport` : ""}`);
      if (unvalued > 0) toast.warning(`${unvalued} card${unvalued === 1 ? " was" : "s were"} saved without a value. Add it from the card's page.`);
      await qc.invalidateQueries();
      navigate({ to: "/vault" });
    } catch (e) {
      toast.error(`${saved} saved. ${e instanceof Error ? e.message : "Save failed"}`);
      await qc.invalidateQueries();
    } finally {
      for (const warning of filingWarnings) toast.warning(warning);
      setSaving(false);
    }
  }

  const doneCount = items.filter((x) => x.status === "done").length;
  const pending = items.some((x) => x.status === "queued" || x.status === "error");
  const total = items.reduce((s, x) => s + (x.result?.estimated_value ?? 0), 0);

  return (
    <AppShell header={<TopBar left="Mail day // batch" right={`${items.length} cards`} />}>
      <div className="space-y-4 px-4 pt-5 pb-6 animate-rise">
        <Panel>
          <p className="text-sm">Snap each card's front, one after another. Add backs if you want, then identify the whole stack at once.</p>
          <Link to="/scan" className="mt-2 inline-block font-mono text-[11px] uppercase text-primary">Single scan →</Link>
        </Panel>

        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => setCam({ side: "front" })} className="h-12 rounded-[10px] bg-primary text-sm font-semibold text-primary-foreground">
            + Snap card
          </button>
          <button onClick={() => fileRef.current?.click()} className="h-12 rounded-[10px] border border-border bg-surface text-sm font-semibold">
            Upload photos
          </button>
        </div>
        <input
          ref={fileRef} hidden multiple type="file" accept="image/*"
          onChange={async (e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            for (const f of files) placePhoto(await fileToDataUrl(f), "front");
          }}
        />

        {items.length > 0 && (
          <ul className="space-y-2">
            {items.map((it, i) => (
              <li key={it.id} className="flex gap-3 rounded-[10px] border border-border bg-surface p-2">
                <img src={it.front} alt={`Card ${i + 1}`} className="aspect-[5/7] w-14 shrink-0 rounded object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[10px] uppercase tracking-[0.15em] text-primary">
                    #{i + 1} · {it.status === "reading" ? "reading…" : it.status}
                  </div>
                  {it.result ? (
                    <>
                      <div className="truncate text-sm font-semibold">{it.result.player ?? "Unknown player"}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {[it.result.year, it.result.set_name, it.result.card_number && `#${it.result.card_number}`].filter(Boolean).join(" ")}
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground">{usd(it.result.estimated_value)} AI est.</div>
                    </>
                  ) : it.error ? (
                    <div className="text-xs text-destructive">{it.error}</div>
                  ) : (
                    <div className="text-xs text-muted-foreground">{it.back ? "Front + back" : "Front only"}</div>
                  )}
                </div>
                <div className="flex flex-col items-end justify-between gap-1">
                  <button onClick={() => setItems((xs) => xs.filter((x) => x.id !== it.id))} className="text-xs text-muted-foreground" aria-label="Remove card">✕</button>
                  {!it.back && it.status !== "done" && (
                    <button onClick={() => setCam({ side: "back", target: it.id })} className="font-mono text-[10px] uppercase text-primary">+ back</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {items.length > 0 && (
          <>
            {doneCount > 0 && (
              <p className="font-mono text-[11px] text-muted-foreground">
                {doneCount} identified · {usd(total)} AI est. total. Review each card in the vault afterwards — AI can misread cards.
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <button disabled={!pending || running || saving} onClick={identifyAll} className="h-12 rounded-[10px] border border-primary/60 bg-surface text-sm font-semibold disabled:opacity-40">
                {running ? "Reading stack…" : "Identify all"}
              </button>
              <button disabled={!doneCount || running || saving} onClick={saveAll} className="h-12 rounded-[10px] bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-40">
                {saving ? "Saving…" : `Save ${doneCount || ""} to vault`}
              </button>
            </div>
          </>
        )}

        {crop && (
          <PhotoCropper
            src={crop.src}
            onClose={() => setCrop(null)}
            onSave={(url) => {
              placePhoto(url, crop.side, crop.target);
              const again = crop.side === "front";
              setCrop(null);
              if (again) setCam({ side: "front" });
            }}
          />
        )}
        {cam && (
          <CameraCapture
            side={cam.side}
            onClose={() => setCam(null)}
            onCapture={(url) => { setCrop({ src: url, ...cam }); setCam(null); }}
            onFallback={() => { setCam(null); setTimeout(() => fileRef.current?.click(), 0); }}
          />
        )}
      </div>
    </AppShell>
  );
}
