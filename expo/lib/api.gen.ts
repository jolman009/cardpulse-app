// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface GetVaultSummaryOutput {
  cardCount: number;
  valuedCount: number;
  estimatedTotal: number;
}
export function getVaultSummary(): Promise<GetVaultSummaryOutput> {
  return api.get<GetVaultSummaryOutput>(`/api/public/vault-summary`);
}

export interface ListCardsInput {
  offset?: number;
  q?: string;
  status?: "all" | "forTrade" | "graded" | "raw";
  sport?: string;
  containerId?: string;
  sort?: "recent" | "value" | "year" | "player";
}
export interface ListCardsOutput {
  cards: {
    id: string;
    player: string;
    team: string | null;
    year: number | null;
    manufacturer: string | null;
    setName: string | null;
    cardNumber: string | null;
    category: string | null;
    gradingCompany: string | null;
    grade: string | null;
    estimatedValue: number | null;
    valueNote: string | null;
    forTrade: boolean;
    photoUrl: string | null;
    createdAt: string;
  }[];
  total: number;
  nextOffset: number | null;
}
export function listCards(input: ListCardsInput = {}): Promise<ListCardsOutput> {
  return api.get<ListCardsOutput>(`/api/public/cards` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListContainersOutput {
  containers: {
    id: string;
    name: string;
    type: string;
    cardCount: number;
  }[];
}
export function listContainers(): Promise<ListContainersOutput> {
  return api.get<ListContainersOutput>(`/api/public/containers`);
}
