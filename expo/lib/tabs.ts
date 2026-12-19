import type { SFSymbol } from "sf-symbols-typescript";

/** One bottom tab. Both tab layouts map over {@link tabs}, so the phones and Quick view never drift apart. */
export interface AppTab {
  /** Route folder under `app/(tabs)/`. */
  name: string;
  title: string;
  /** iPhone icon: outline at rest, filled when selected. */
  sf: { default: SFSymbol; selected: SFSymbol };
  /** Android icon (Material Symbol name). */
  md: string;
  /** Quick view icon (Material Symbol name). */
  web: string;
}

// Same order as the website's bottom bar.
export const tabs: AppTab[] = [
  { name: "(home)", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "scan", title: "Scan", sf: { default: "camera", selected: "camera.fill" }, md: "photo_camera", web: "photo_camera" },
  { name: "vault", title: "Vault", sf: { default: "square.stack", selected: "square.stack.fill" }, md: "style", web: "style" },
  { name: "trade", title: "Trade", sf: { default: "arrow.left.arrow.right", selected: "arrow.left.arrow.right" }, md: "swap_horiz", web: "swap_horiz" },
  { name: "me", title: "Me", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
];

export const WEBSITE = "https://cardpulse.app";
