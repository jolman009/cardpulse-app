import { useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import type { Card } from "@/lib/cards";
import { deliverFile } from "@/lib/download";
import { buildPortfolioReport } from "@/lib/report";

type Ready = { cards: Card[]; blob: Blob; pages: number; filename: string };

/** Shrinks a stored photo to a small JPEG so the report stays light and always embeds. */
async function thumbnail(url: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const src = URL.createObjectURL(await res.blob());
    try {
      const img = new Image();
      img.src = src;
      await img.decode();
      const scale = Math.min(1, 360 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
      return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
    } finally {
      URL.revokeObjectURL(src);
    }
  } catch {
    return null;
  }
}

export function PortfolioReportPanel({ cards }: { cards: Card[] }) {
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<Ready | null>(null);
  // A report built from older card data is never offered for download.
  const current = ready && ready.cards === cards ? ready : null;

  const create = async () => {
    setBusy(true);
    try {
      const report = buildPortfolioReport(cards);
      const photos = new Map<string, Uint8Array>();
      const top = report.holdings
        .filter((c) => c.estimated_value != null && c.front_path)
        .slice(0, 10);
      if (top.length) {
        const { data } = await supabase.storage.from("card-photos").createSignedUrls(
          top.map((c) => c.front_path as string),
          300,
        );
        await Promise.all(
          top.map(async (c) => {
            const url = data?.find((d) => d.path === c.front_path)?.signedUrl;
            const bytes = url ? await thumbnail(url) : null;
            if (bytes) photos.set(c.id, bytes);
          }),
        );
      }
      const { data: auth } = await supabase.auth.getUser();
      const { buildReportPdf } = await import("@/lib/report-pdf");
      const generatedAt = new Date();
      const { bytes, pages } = await buildReportPdf(report, {
        generatedAt,
        photos,
        ...(auth.user?.email ? { owner: auth.user.email } : {}),
      });
      setReady({
        cards,
        pages,
        blob: new Blob([bytes.slice().buffer as ArrayBuffer], { type: "application/pdf" }),
        filename: `cardpulse-portfolio-report-${generatedAt.toISOString().slice(0, 10)}.pdf`,
      });
    } catch (e) {
      console.error(e);
      toast.error("Couldn't create the report. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <div className="label-mono">Portfolio report · PDF</div>
      <p className="mt-2 text-[13px] leading-snug text-muted-foreground">
        A dated statement of your collection: estimated total, cost and gain, value by sport and
        grade, your top cards with photos, and the full inventory. Handy for your own records or to
        share with an insurer.
      </p>
      <p className="mt-2 font-mono text-[10px] text-muted-foreground">
        Values are <span className="text-primary">estimates</span>, not a professional appraisal.
      </p>
      {current ? (
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Button size="sm" onClick={() => void deliverFile(current.blob, current.filename)}>
            <Download /> Download PDF ({current.pages} {current.pages === 1 ? "page" : "pages"})
          </Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={create}>
            Rebuild
          </Button>
        </div>
      ) : (
        <Button size="sm" className="mt-3 w-full" disabled={busy || !cards.length} onClick={create}>
          {busy ? <Loader2 className="animate-spin" /> : <FileText />}
          {busy
            ? "Creating report…"
            : cards.length
              ? `Create PDF report (${cards.length} cards)`
              : "Add a card to create a report"}
        </Button>
      )}
    </Panel>
  );
}
