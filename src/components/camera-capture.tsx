import { useEffect, useRef, useState } from "react";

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
          setReady(true);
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
    if (!v || !v.videoWidth) return;
    const max = 1280;
    const scale = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * scale);
    c.height = Math.round(v.videoHeight * scale);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    onCapture(c.toDataURL("image/jpeg", 0.85));
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <div className="flex items-center justify-between px-4 py-3 font-mono text-[11px] uppercase tracking-[0.15em] text-primary">
        <span>Capture // {side}</span>
        <button onClick={onClose} className="text-muted-foreground">Cancel</button>
      </div>
      <div className="relative flex-1 overflow-hidden">
        <video ref={videoRef} playsInline muted className="absolute inset-0 size-full object-cover" />
        {ready && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="aspect-[5/7] h-[70%] rounded-[10px] border-2 border-primary/70" />
          </div>
        )}
        {error && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground">
            {error}
          </div>
        )}
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-6 py-5">
        <button onClick={onFallback} className="justify-self-start text-xs font-semibold text-muted-foreground">
          Upload photo
        </button>
        <button
          onClick={snap}
          disabled={!ready}
          aria-label="Take photo"
          className="size-16 rounded-full border-4 border-primary bg-primary/20 disabled:opacity-30"
        />
        <span />
      </div>
    </div>
  );
}
