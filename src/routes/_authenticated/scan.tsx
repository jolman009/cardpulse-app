import { createFileRoute, Link, useNavigate, useRouteContext } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell, Panel, TopBar } from "@/components/app-shell";
import { CameraCapture } from "@/components/camera-capture";
import { PhotoCropper } from "@/components/photo-cropper";
import { CardForm, type CardDraft } from "@/components/card-form";
import { identifyCard, type Variation } from "@/lib/ai.functions";
import { prepareIdentificationPhotos } from "@/lib/ai-photo";
import { saveCardValue, VALUE_NOT_SAVED } from "@/lib/card-value";
import { fileToDataUrl, uploadPhoto, usd } from "@/lib/cards";
import { addSavedCardToSportContainer } from "@/lib/containers";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/scan")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Scan a card — CardPulse" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Photograph a sports card to identify and add it to your vault." },
      { property: "og:title", content: "Scan a card — CardPulse" },
      { property: "og:description", content: "Camera-based sports card identification." },
    ],
  }),
  component: Scan,
});

const EMPTY: CardDraft = { player: "", verification: "unverified" };

function Scan() {
  const { user } = useRouteContext({ from: "/_authenticated" });
  const navigate = useNavigate();
  const qc = useQueryClient();
  const identify = useServerFn(identifyCard);
  const [front, setFront] = useState<string | null>(null);
  const [back, setBack] = useState<string | null>(null);
  const [draft, setDraft] = useState<CardDraft | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [variations, setVariations] = useState<Variation[]>([]);
  const [baseSet, setBaseSet] = useState<string>("");
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState<"id" | "save" | null>(null);
  const [cam, setCam] = useState<"front" | "back" | null>(null);
  const [crop, setCrop] = useState<{ src: string; side: "front" | "back" } | null>(null);
  // The amount the AI last suggested; a different amount at save time was typed by the collector.
  const aiSuggested = useRef<number | null>(null);
  const frontRef = useRef<HTMLInputElement>(null);
  const backRef = useRef<HTMLInputElement>(null);

  async function pick(file: File | undefined, side: "front" | "back") {
    if (!file) return;
    const url = await fileToDataUrl(file);
    setCrop({ src: url, side });
  }

  async function runIdentify() {
    if (!front) return;
    setBusy("id");
    window.gtag?.("event", "scan_identify", { has_back: !!back });
    try {
      const photos = await prepareIdentificationPhotos(front, back);
      const r = await identify({ data: photos });
      const { confidence: conf, variations: vars, ...rest } = r;
      const list = (Array.isArray(vars) ? vars : []).filter((v) => v?.name).slice(0, 4);
      setVariations(list);
      setBaseSet(rest.set_name ?? "");
      setPicked(null);
      setConfidence(typeof conf === "number" ? conf : null);
      const graded = !!rest.grading_company && !!rest.grade;
      aiSuggested.current = rest.estimated_value ?? null;
      setDraft({ ...EMPTY, ...rest, player: rest.player ?? "", verification: graded ? "graded" : "unverified" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Identification failed");
    } finally {
      setBusy(null);
    }
  }

  function pickVariation(v: Variation) {
    if (!draft) return;
    setPicked(v.name);
    const isBase = /^base$/i.test(v.name.trim());
    if (v.estimated_value != null) aiSuggested.current = v.estimated_value;
    setDraft({
      ...draft,
      set_name: [baseSet, isBase ? "" : v.name].filter(Boolean).join(" ") || null,
      estimated_value: v.estimated_value ?? draft.estimated_value ?? null,
    });
  }

  async function save() {
    if (!draft) return;
    if (!draft.player?.trim()) { toast.error("Player name is required"); return; }
    setBusy("save");
    try {
      const front_path = front ? await uploadPhoto(user.id, front, "front") : null;
      const back_path = back ? await uploadPhoto(user.id, back, "back") : null;
      // The card is saved first without a value; the value, its note and its first history entry then save together.
      const { estimated_value: amount, value_note: aiNote, ...details } = draft;
      const fromAi = amount != null && aiSuggested.current != null && Math.abs(Number(amount) - aiSuggested.current) < 0.005;
      const { data, error } = await supabase.from("cards").insert({ ...details, front_path, back_path }).select().single();
      if (error) throw error;
      let valueWarning: string | null = null;
      if (amount != null) {
        try {
          // A typed amount is the collector's own value, so the AI's explanation is dropped with it.
          await saveCardValue(supabase, data.id, Number(amount), fromAi ? "ai_estimate" : "user", fromAi ? (aiNote ?? null) : null);
        } catch {
          valueWarning = VALUE_NOT_SAVED;
        }
      }
      const filing = await addSavedCardToSportContainer(data);
      await qc.invalidateQueries();
      window.gtag?.("event", "save_card", { method: confidence != null ? "scan" : "manual", cards: 1, has_value: amount != null && !valueWarning });
      toast.success(filing.containerName ? `Added to vault and ${filing.containerName}` : "Added to vault");
      if (valueWarning) toast.warning(valueWarning);
      if (filing.warning) toast.warning(filing.warning);
      navigate({ to: "/card/$id", params: { id: data.id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <AppShell header={<TopBar left="Scan // capture" right={draft ? "review" : "step 1/2"} />}>
      <div className="space-y-4 px-4 pt-5 animate-rise">
        {!draft && (
          <Link to="/batch" className="block rounded-[10px] border border-primary/40 bg-surface px-4 py-3 text-sm">
            <span className="font-semibold">Mail day?</span> <span className="text-muted-foreground">Batch-scan a whole stack →</span>
          </Link>
        )}
        <div className="grid grid-cols-2 gap-3">
          {(["front", "back"] as const).map((side) => {
            const img = side === "front" ? front : back;
            return (
              <button
                key={side}
                onClick={() => setCam(side)}
                className="relative aspect-[5/7] overflow-hidden rounded-[10px] border border-pulse/50 bg-surface"
              >
                {img ? (
                  <img src={img} alt={`Card ${side}`} className="absolute inset-0 size-full object-cover" />
                ) : (
                  <span className="absolute inset-0 grid place-items-center font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                    + {side}{side === "back" ? " (optional)" : ""}
                  </span>
                )}
                {busy === "id" && <span className="absolute inset-x-2 h-0.5 bg-pulse animate-sweep" />}
                <span className="absolute left-1.5 top-1.5 size-4 rounded-tl-md border-l-2 border-t-2 border-pulse" />
                <span className="absolute right-1.5 top-1.5 size-4 rounded-tr-md border-r-2 border-t-2 border-pulse" />
                <span className="absolute bottom-1.5 left-1.5 size-4 rounded-bl-md border-b-2 border-l-2 border-pulse" />
                <span className="absolute bottom-1.5 right-1.5 size-4 rounded-br-md border-b-2 border-r-2 border-pulse" />
              </button>
            );
          })}
        </div>
        <input ref={frontRef} hidden type="file" accept="image/*" onChange={(e) => { void pick(e.target.files?.[0], "front"); e.target.value = ""; }} />
        <input ref={backRef} hidden type="file" accept="image/*" onChange={(e) => { void pick(e.target.files?.[0], "back"); e.target.value = ""; }} />

        {crop && <PhotoCropper src={crop.src} onClose={() => setCrop(null)} onSave={(url) => { crop.side === "front" ? setFront(url) : setBack(url); setCrop(null); }} />}

        {cam && (
          <CameraCapture
            side={cam}
            onClose={() => setCam(null)}
            onCapture={(url) => { setCrop({ src: url, side: cam }); setCam(null); }}
            onFallback={() => { const r = cam === "front" ? frontRef : backRef; setCam(null); setTimeout(() => r.current?.click(), 0); }}
          />
        )}

        {!draft && (
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => { aiSuggested.current = null; setDraft({ ...EMPTY }); }}
              className="h-12 rounded-[10px] border border-border bg-surface text-sm font-semibold"
            >
              Enter manually
            </button>
            <button
              disabled={!front || !!busy}
              onClick={runIdentify}
              className="h-12 rounded-[10px] bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-40"
            >
              {busy === "id" ? "Reading card…" : "Identify"}
            </button>
          </div>
        )}

        {draft && (
          <>
            <Panel>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-primary">
                  {confidence != null ? `Match · ${Math.round(confidence * 100)}%` : "Manual entry"}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">{usd(draft.estimated_value ?? null)}{" "}
                  {draft.estimated_value == null || (aiSuggested.current != null && Math.abs(Number(draft.estimated_value) - aiSuggested.current) < 0.005) ? "AI est." : "your value"}
                </span>
              </div>
              {draft.value_note && <p className="mt-2 text-xs text-muted-foreground">{draft.value_note}</p>}
              <p className="mt-2 text-xs text-muted-foreground">Review every field — AI can misread cards.</p>
            </Panel>
            {variations.length > 0 && (
              <Panel>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-primary">Which version is it?</span>
                  <span className="font-mono text-[10px] text-muted-foreground">tap to confirm</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Parallels look alike in photos — compare the cue to your card.</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {variations.map((v) => {
                    const on = picked === v.name;
                    return (
                      <button
                        key={v.name}
                        type="button"
                        aria-pressed={on}
                        onClick={() => pickVariation(v)}
                        className={`rounded-[10px] border p-3 text-left transition ${on ? "border-primary bg-primary/10" : "border-border bg-surface"}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold">{v.name}</span>
                          <span className="font-mono text-[10px] text-muted-foreground">{Math.round((v.likelihood ?? 0) * 100)}%</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{v.look}</p>
                        <p className="mt-2 font-mono text-xs">{usd(v.estimated_value ?? null)} <span className="text-muted-foreground">AI est.</span></p>
                      </button>
                    );
                  })}
                </div>
              </Panel>
            )}
            <CardForm value={draft} onChange={setDraft} />
            <div className="grid grid-cols-2 gap-3 pb-4">
              <button
                onClick={() => { setDraft(null); setConfidence(null); setVariations([]); setPicked(null); }}
                className="h-12 rounded-[10px] border border-border bg-surface text-sm font-semibold"
              >
                Back
              </button>
              <button
                disabled={!!busy}
                onClick={save}
                className="h-12 rounded-[10px] bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-40"
              >
                {busy === "save" ? "Saving…" : "Add to vault"}
              </button>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
