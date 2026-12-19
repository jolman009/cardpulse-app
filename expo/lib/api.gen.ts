// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface CheckCardEbayPricesInput {
  id: string;
}
export interface CheckCardEbayPricesOutput {
  card: {
    id: string;
    player: string;
    team: string | null;
    year: number | null;
    manufacturer: string | null;
    setName: string | null;
    cardNumber: string | null;
    category: string | null;
    condition: string | null;
    gradingCompany: string | null;
    grade: string | null;
    certNumber: string | null;
    verificationLabel: string;
    forTrade: boolean;
    purchasePrice: number | null;
    estimatedValue: number | null;
    valueSourceLabel: string | null;
    valueNote: string | null;
    notes: string | null;
    frontPhotoUrl: string | null;
    backPhotoUrl: string | null;
    containers: {
      id: string;
      name: string;
      kind: string;
    }[];
    valueHistory: {
      value: number;
      sourceLabel: string;
      recordedAt: string;
    }[];
    createdAt: string;
  };
  note: string | null;
  median: number | null;
  low: number | null;
  high: number | null;
  count: number;
  searchUrl: string;
  listings: {
    title: string;
    price: number;
    url: string | null;
    condition: string | null;
  }[];
}
export function checkCardEbayPrices(input: CheckCardEbayPricesInput): Promise<CheckCardEbayPricesOutput> {
  const { id, ...rest } = input;
  return api.post<CheckCardEbayPricesOutput>(`/api/public/cards/${encodeURIComponent(String(id))}/ebay`, rest);
}

export interface CreateCardInput {
  player: string;
  team?: string | null;
  year?: number | null;
  manufacturer?: string | null;
  setName?: string | null;
  cardNumber?: string | null;
  condition?: string | null;
  gradingCompany?: string | null;
  grade?: string | null;
  certNumber?: string | null;
  category?: ("Baseball" | "Basketball" | "Football" | "Hockey" | "Soccer" | "Other") | null;
  purchasePrice?: number | null;
  estimatedValue?: number | null;
  valueSource?: "ai_estimate" | "user";
  valueNote?: string | null;
  frontPhoto?: string | null;
  backPhoto?: string | null;
}
export interface CreateCardOutput {
  id: string;
  containerName: string | null;
  filingNote: string | null;
}
export function createCard(input: CreateCardInput): Promise<CreateCardOutput> {
  return api.post<CreateCardOutput>(`/api/public/cards`, input);
}

export interface DeleteAccountOutput {
  deleted: boolean;
}
/** Permanently deletes the signed-in collector's account, cards, photos, value history, binders and share links. */
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
}

export interface GetCardInput {
  id: string;
}
export interface GetCardOutput {
  id: string;
  player: string;
  team: string | null;
  year: number | null;
  manufacturer: string | null;
  setName: string | null;
  cardNumber: string | null;
  category: string | null;
  condition: string | null;
  gradingCompany: string | null;
  grade: string | null;
  certNumber: string | null;
  verificationLabel: string;
  forTrade: boolean;
  purchasePrice: number | null;
  estimatedValue: number | null;
  valueSourceLabel: string | null;
  valueNote: string | null;
  notes: string | null;
  frontPhotoUrl: string | null;
  backPhotoUrl: string | null;
  containers: {
    id: string;
    name: string;
    kind: string;
  }[];
  valueHistory: {
    value: number;
    sourceLabel: string;
    recordedAt: string;
  }[];
  createdAt: string;
}
export function getCard(input: GetCardInput): Promise<GetCardOutput> {
  const { id, ...rest } = input;
  return api.get<GetCardOutput>(`/api/public/cards/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetVaultSummaryOutput {
  cardCount: number;
  valuedCount: number;
  estimatedTotal: number;
  valueSeries: number[];
}
export function getVaultSummary(): Promise<GetVaultSummaryOutput> {
  return api.get<GetVaultSummaryOutput>(`/api/public/vault-summary`);
}

export interface IdentifyCardPhotosInput {
  front: string;
  back?: string | null;
}
export interface IdentifyCardPhotosOutput {
  player: string | null;
  team: string | null;
  year: number | null;
  manufacturer: string | null;
  setName: string | null;
  cardNumber: string | null;
  condition: string | null;
  gradingCompany: string | null;
  grade: string | null;
  certNumber: string | null;
  category: string | null;
  estimatedValue: number | null;
  valueNote: string | null;
  confidence: number | null;
}
export function identifyCardPhotos(input: IdentifyCardPhotosInput): Promise<IdentifyCardPhotosOutput> {
  return api.post<IdentifyCardPhotosOutput>(`/api/public/scan-identify`, input);
}

export interface ListCardsInput {
  offset?: number;
  limit?: number;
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
    verificationLabel: string;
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

export interface RefreshCardEstimateInput {
  id: string;
}
export interface RefreshCardEstimateOutput {
  card: {
    id: string;
    player: string;
    team: string | null;
    year: number | null;
    manufacturer: string | null;
    setName: string | null;
    cardNumber: string | null;
    category: string | null;
    condition: string | null;
    gradingCompany: string | null;
    grade: string | null;
    certNumber: string | null;
    verificationLabel: string;
    forTrade: boolean;
    purchasePrice: number | null;
    estimatedValue: number | null;
    valueSourceLabel: string | null;
    valueNote: string | null;
    notes: string | null;
    frontPhotoUrl: string | null;
    backPhotoUrl: string | null;
    containers: {
      id: string;
      name: string;
      kind: string;
    }[];
    valueHistory: {
      value: number;
      sourceLabel: string;
      recordedAt: string;
    }[];
    createdAt: string;
  };
  note: string | null;
}
export function refreshCardEstimate(input: RefreshCardEstimateInput): Promise<RefreshCardEstimateOutput> {
  const { id, ...rest } = input;
  return api.post<RefreshCardEstimateOutput>(`/api/public/cards/${encodeURIComponent(String(id))}/estimate`, rest);
}

export interface UpdateCardInput {
  id: string;
  player?: string;
  team?: string | null;
  year?: number | null;
  manufacturer?: string | null;
  setName?: string | null;
  cardNumber?: string | null;
  condition?: string | null;
  gradingCompany?: string | null;
  grade?: string | null;
  certNumber?: string | null;
  category?: ("Baseball" | "Basketball" | "Football" | "Hockey" | "Soccer" | "Other") | null;
  purchasePrice?: number | null;
  estimatedValue?: number | null;
  notes?: string | null;
  forTrade?: boolean;
}
export interface UpdateCardOutput {
  card: {
    id: string;
    player: string;
    team: string | null;
    year: number | null;
    manufacturer: string | null;
    setName: string | null;
    cardNumber: string | null;
    category: string | null;
    condition: string | null;
    gradingCompany: string | null;
    grade: string | null;
    certNumber: string | null;
    verificationLabel: string;
    forTrade: boolean;
    purchasePrice: number | null;
    estimatedValue: number | null;
    valueSourceLabel: string | null;
    valueNote: string | null;
    notes: string | null;
    frontPhotoUrl: string | null;
    backPhotoUrl: string | null;
    containers: {
      id: string;
      name: string;
      kind: string;
    }[];
    valueHistory: {
      value: number;
      sourceLabel: string;
      recordedAt: string;
    }[];
    createdAt: string;
  };
  note: string | null;
}
export function updateCard(input: UpdateCardInput): Promise<UpdateCardOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateCardOutput>(`/api/public/cards/${encodeURIComponent(String(id))}`, rest);
}
