import type { Href } from "expo-router";
import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";

import { ZoomLink } from "@/components/ui/ZoomLink";
import { money } from "@/lib/money";

import type { VaultCard } from "./card-tile";

/** Makes a card tile or row open that card's details. */
export function CardLink({ card, style, children }: { card: VaultCard; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const value = card.estimatedValue != null ? `estimated ${money(card.estimatedValue)}` : "no value yet";
  return (
    <ZoomLink href={`/card/${card.id}` as Href} style={style} accessibilityLabel={`${card.player}, ${value}. Opens card details`}>
      {children}
    </ZoomLink>
  );
}
