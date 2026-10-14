import { useState } from "react";
import { createPortal } from "react-dom";
import Cropper from "react-easy-crop";
import { RotateCw, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cropPhoto, type CropArea } from "@/lib/photo-crop";

export function PhotoCropper({ src, onSave, onClose }: { src: string; onSave: (photo: string) => Promise<void> | void; onClose: () => void }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [aspect, setAspect] = useState(5 / 7);
  const [area, setArea] = useState<CropArea | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (!area) return;
    setBusy(true);
    setError("");
    try { await onSave(await cropPhoto(src, area)); }
    catch (e) { setError(e instanceof Error ? e.message : "Couldn't crop this photo."); }
    finally { setBusy(false); }
  }

  if (typeof document === "undefined") return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Crop card photo" className="fixed inset-0 z-50 flex h-dvh flex-col bg-background">
      <div className="flex shrink-0 items-center justify-between px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <h2 className="font-mono text-xs uppercase text-primary">Crop card photo</h2>
        <Button variant="ghost" size="icon" aria-label="Cancel crop" disabled={busy} onClick={onClose}><X /></Button>
      </div>
      <div className="relative min-h-0 flex-1">
        <Cropper image={src} crop={crop} zoom={zoom} aspect={aspect} rotation={rotation} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, pixels) => setArea(pixels)} objectFit="contain" showGrid={false} />
      </div>
      <div className="mx-auto w-full max-w-[430px] space-y-3 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3">
          <label htmlFor="crop-zoom" className="text-xs text-muted-foreground">Zoom</label>
          <input id="crop-zoom" className="min-w-0 flex-1 accent-primary" type="range" min="1" max="3" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
          <Button variant="outline" size="icon" title="Switch portrait / landscape" aria-label="Switch portrait / landscape" onClick={() => { setAspect(aspect === 5 / 7 ? 7 / 5 : 5 / 7); setCrop({ x: 0, y: 0 }); setRotation(0); }}><RotateCw /></Button>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button className="h-12 w-full" disabled={!area || busy} onClick={save}><Check />{busy ? "Saving…" : "Use cropped photo"}</Button>
      </div>
    </div>, document.body
  );
}