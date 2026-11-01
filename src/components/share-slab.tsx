import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { cardTitle, usd, VERIFICATION_LABEL, type Card } from "@/lib/cards";

const APP_URL = "https://diamond-card-vault.lovable.app";
// Canvas output is a standalone image, so brand colors are baked in here.
const C = { bg: "#0b1418", panel: "#111d22", mint: "#3ff2c0", text: "#e8f4f1", muted: "#7f9a96", line: "#1f3238" };

function loadImg(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

function rr(x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, r: number) {
  x.beginPath();
  x.roundRect(a, b, w, h, r);
}

// Truncate a string so it never runs past the space available on its line.
function fit(x: CanvasRenderingContext2D, s: string, max: number) {
  if (x.measureText(s).width <= max) return s;
  let t = s;
  while (t.length > 1 && x.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t}…`;
}

async function drawSlab(card: Card, photo: string | null | undefined): Promise<Blob> {
  const W = 1080, H = 1350;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d")!;
  await document.fonts?.ready;
  const sans = "'Space Grotesk', system-ui, sans-serif";
  const mono = "'IBM Plex Mono', ui-monospace, monospace";

  x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
  // grid
  x.strokeStyle = C.line; x.lineWidth = 1;
  for (let i = 0; i <= W; i += 54) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (let j = 0; j <= H; j += 54) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }

  // slab case
  const sx = 200, sy = 70, sw = 680, sh = 1010;
  x.shadowColor = "rgba(63,242,192,0.35)"; x.shadowBlur = 60;
  rr(x, sx, sy, sw, sh, 36); x.fillStyle = "rgba(232,244,241,0.08)"; x.fill();
  x.shadowBlur = 0;
  x.strokeStyle = "rgba(232,244,241,0.45)"; x.lineWidth = 4; x.stroke();

  // label
  rr(x, sx + 28, sy + 28, sw - 56, 150, 16); x.fillStyle = C.panel; x.fill();
  x.strokeStyle = C.mint; x.lineWidth = 2; x.stroke();
  // cardTitle already starts with the year — don't prefix it again
  const labelMax = sx + sw - 56 - 120 - 24 - (sx + 56);
  x.fillStyle = C.muted; x.font = `500 22px ${mono}`;
  x.fillText(fit(x, cardTitle(card).toUpperCase(), labelMax), sx + 56, sy + 72);
  x.fillStyle = C.text; x.font = `700 46px ${sans}`;
  x.fillText(fit(x, card.player || "Unknown player", labelMax), sx + 56, sy + 128);
  x.fillStyle = C.muted; x.font = `500 20px ${mono}`;
  x.fillText(fit(x, [card.card_number ? `#${card.card_number}` : null, card.category].filter(Boolean).join("  ·  ").toUpperCase(), labelMax), sx + 56, sy + 160);

  // grade badge
  const graded = !!card.grade;
  const bx = sx + sw - 56 - 120, by = sy + 46;
  rr(x, bx, by, 120, 114, 14); x.fillStyle = graded ? C.mint : C.line; x.fill();
  x.fillStyle = graded ? C.bg : C.text; x.textAlign = "center";
  x.font = `600 18px ${mono}`; x.fillText((graded ? card.grading_company || "GRADE" : "RAW").toUpperCase().slice(0, 6), bx + 60, by + 34);
  x.font = `700 54px ${sans}`; x.fillText(graded ? String(card.grade).slice(0, 4) : "—", bx + 60, by + 94);
  x.textAlign = "left";

  // photo
  const px = sx + 60, py = sy + 210, pw = sw - 120, ph = sh - 250;
  rr(x, px, py, pw, ph, 12); x.fillStyle = C.panel; x.fill();
  if (photo) {
    try {
      const img = await loadImg(photo);
      const s = Math.min(pw / img.width, ph / img.height);
      const w = img.width * s, h = img.height * s;
      x.save(); rr(x, px, py, pw, ph, 12); x.clip();
      x.drawImage(img, px + (pw - w) / 2, py + (ph - h) / 2, w, h);
      x.restore();
    } catch { /* keep empty frame */ }
  }

  // footer: value + brand
  const value = card.estimated_value == null ? null : Number(card.estimated_value);
  x.fillStyle = C.muted; x.font = `500 22px ${mono}`;
  x.fillText("EST. VALUE", 80, 1150);
  x.fillStyle = C.mint; x.font = `700 72px ${sans}`;
  x.fillText(value == null ? "—" : usd(value), 80, 1225);
  x.fillStyle = C.muted; x.font = `500 18px ${mono}`;
  x.fillText(`${VERIFICATION_LABEL[card.verification].toUpperCase()} · ESTIMATE, NOT A SALE PRICE`, 80, 1262);
  x.textAlign = "right";
  x.fillStyle = C.text; x.font = `700 34px ${sans}`;
  x.fillText("◆ DIAMOND VAULT", W - 80, 1180);
  x.fillStyle = C.mint; x.font = `500 20px ${mono}`;
  x.fillText(APP_URL.replace("https://", ""), W - 80, 1222);
  x.textAlign = "left";

  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("render failed"))), "image/png"));
}

export function ShareSlab({ card, photoUrl, onClose }: { card: Card; photoUrl: string | null | undefined; onClose: () => void }) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    let url: string | null = null;
    drawSlab(card, photoUrl).then((b) => { setBlob(b); url = URL.createObjectURL(b); setPreview(url); })
      .catch(() => toast.error("Couldn't build the share image"));
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [card, photoUrl]);

  const name = `${(card.player || "card").replace(/\W+/g, "-").toLowerCase()}-diamond-vault.png`;
  const text = `My ${card.year ?? ""} ${card.player ?? "card"} on Diamond Vault`.replace(/\s+/g, " ");

  function save() {
    if (!preview) return;
    const a = document.createElement("a");
    a.href = preview; a.download = name; a.click();
  }
  async function share() {
    if (!blob) return;
    const file = new File([blob], name, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text, url: APP_URL }); } catch { /* cancelled */ }
    } else save();
  }
  async function copyLink() {
    await navigator.clipboard.writeText(`${text} — ${APP_URL}`);
    toast.success("Link copied");
  }

  return createPortal(
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur" role="dialog" aria-label="Share card">
      <div className="mx-auto flex h-full w-full max-w-[430px] flex-col p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Showcase slab</h2>
        <button onClick={onClose} className="font-mono text-xs uppercase text-primary">Close</button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center py-4">
        {preview ? (
          <img src={preview} alt="Share image preview" className="max-h-full max-w-full rounded-[10px] border border-border" />
        ) : (
          <p className="font-mono text-xs text-muted-foreground">Building image…</p>
        )}
      </div>
      <p className="mb-2 text-center font-mono text-[10px] text-muted-foreground">On a phone you can also press and hold the image to save it.</p>
      <div className="grid grid-cols-3 gap-2">
        <button disabled={!blob} onClick={share} className="h-11 rounded-[8px] bg-primary font-mono text-[11px] uppercase tracking-wider text-primary-foreground disabled:opacity-40">Share</button>
        <button disabled={!blob} onClick={save} className="h-11 rounded-[8px] border border-primary/50 font-mono text-[11px] uppercase tracking-wider text-primary disabled:opacity-40">Save image</button>
        <button onClick={copyLink} className="h-11 rounded-[8px] border border-border font-mono text-[11px] uppercase tracking-wider">Copy link</button>
      </div>
      </div>
    </div>,
    document.body,
  );
}
