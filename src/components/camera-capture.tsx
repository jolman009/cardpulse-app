import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { cameraCrop } from "@/lib/photo-crop";

export function CameraCapture({
  side,
  onCapture,
  onClose,
  onFallback,
}: {
  side: "front" | "back";
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
  onFallback: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const guideRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Camera is not available in this browser.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1920 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const v = videoRef.current;
        if (v) {
          v.srcObject = stream;
          await v.play().catch(() => {});
          setReady(v.readyState >= 2);
        }
      } catch (e) {
        const name = e instanceof Error ? e.name : "";
        setError(
          name === "NotAllowedError"
            ? "Camera permission was denied. Allow camera access in your browser settings, or upload a photo instead."
            : "Couldn't open the camera. You can upload a photo instead.",
        );
      }
    }
    start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function snap() {
    const v = videoRef.current;
    const guide = guideRef.current;
    if (!v || !v.videoWidth || !guide) return;
    const viewRect = v.getBoundingClientRect();
    const guideRect = guide.getBoundingClientRect();
    const area = cameraCrop(v.videoWidth, v.videoHeight, viewRect, guideRect);
    const max = 1280;
    const scale = Math.min(1, max / Math.max(area.width, area.height));
    const c = document.createElement("canvas");
    c.width = Math.round(area.width * scale);
    c.height = Math.round(area.height * scale);
    const context = c.getContext("2d");
    if (!context) { setError("Couldn't capture this photo. Upload a photo instead."); return; }
    context.drawImage(v, area.x, area.y, area.width, area.height, 0, 0, c.width, c.height);
    onCapture(c.toDataURL("image/jpeg", 0.92));
  }

  if (typeof document === "undefined") return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Capture card ${side}`} className="fixed inset-0 z-50 flex h-dvh flex-col bg-background">
      <div className="flex shrink-0 items-center justify-between px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] font-mono text-[11px] uppercase text-primary">
        <span>Capture // {side}</span>
        <Button variant="ghost" onClick={onClose} className="text-muted-foreground">Cancel</Button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <video ref={videoRef} playsInline muted onLoadedData={() => setReady(true)} className="absolute inset-0 size-full object-cover" />
        {ready && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div ref={guideRef} className="aspect-[5/7] w-[min(92vw,calc((100dvh-160px)*5/7))] max-h-[94%] rounded-lg border-2 border-primary" />
          </div>
        )}
        {error && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground">
            {error}
          </div>
        )}
      </div>
      <div className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button variant="ghost" onClick={onFallback} className="justify-self-start px-2 text-xs font-semibold text-muted-foreground">
          Upload photo
        </Button>
        <Button
          onClick={snap}
          disabled={!ready}
          aria-label="Take photo"
          className="size-16 rounded-full border-4 border-primary bg-primary/20 disabled:opacity-30"
        />
        <span />
      </div>
    </div>, document.body
  );
}
