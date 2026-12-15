import cardMask from "@/assets/cardpulse-landing-card-mask.png.asset.json";
import pulseMask from "@/assets/cardpulse-landing-pulse-mask.png.asset.json";
import symbol from "@/assets/cardpulse-landing-symbol.png.asset.json";
import badge from "@/assets/cardpulse-landing-badge.png.asset.json";

const maskLayer = (url: string) => ({
  maskImage: `url(${url})`,
  maskSize: "100% 100%",
  maskRepeat: "no-repeat",
});

// The public lockup: card symbol + "CardPulse" + ".app" badge.
// The lettering is two alpha masks filled with theme tokens, so "Card" and
// "Pulse" stay readable in both themes and the letter openings stay see-through.
export function LandingLockup({ className = "" }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="CardPulse.app"
      className={`relative block aspect-[655/198] max-w-full ${className}`}
    >
      <img
        src={symbol.url}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className="absolute inset-y-0 left-0 h-full w-[33.435%]"
      />
      <span
        className="absolute inset-y-0 bg-foreground"
        style={{ left: "33.435%", width: "25.496%", ...maskLayer(cardMask.url) }}
      />
      <span
        className="absolute inset-y-0 bg-pulse"
        style={{ left: "58.931%", width: "29.160%", ...maskLayer(pulseMask.url) }}
      />
      <img
        src={badge.url}
        alt=""
        aria-hidden="true"
        className="absolute inset-y-0 h-full w-[11.908%]"
        style={{ left: "88.092%" }}
      />
    </span>
  );
}
