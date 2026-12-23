// The made-up cards created for the store screenshots: no real players or collectors' cards.
import one from "../../../expo/assets/sample/sample-card-1.jpg.asset.json";
import two from "../../../expo/assets/sample/sample-card-2.jpg.asset.json";
import three from "../../../expo/assets/sample/sample-card-3.jpg.asset.json";

export const sampleCards = {
  top: {
    url: one.url,
    player: "Marcus Delray",
    year: "2019",
    set: "Summit Chrome #12",
    sport: "Basketball",
  },
  second: { url: two.url, player: "Theo Vance" },
  third: { url: three.url, player: "Rafa Montoya" },
} as const;
