import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ from: vi.fn(), select: vi.fn(), upsert: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
import { addSavedCardToSportContainer, findSportContainer } from "@/lib/containers";

const containers = [
  { id: "basketball", name: "Basketball", type: "binder" as const },
  { id: "baseball", name: "Baseball", type: "binder" as const },
  { id: "football", name: "Football", type: "box" as const },
];

describe("automatic sport filing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.from.mockReturnValue({ select: mocks.select, upsert: mocks.upsert });
    mocks.select.mockResolvedValue({ data: containers, error: null });
    mocks.upsert.mockResolvedValue({ error: null });
  });
  it.each(["Basketball", "Football", "Baseball"])("files a saved %s card in its existing sport container", async (category) => {
    expect(await addSavedCardToSportContainer({ id: "new-card", category })).toEqual({ containerName: category, warning: null });
    expect(mocks.from).toHaveBeenCalledWith("card_containers");
    expect(mocks.upsert).toHaveBeenCalledExactlyOnceWith(
      [{ card_id: "new-card", container_id: category.toLowerCase() }],
      { onConflict: "card_id,container_id", ignoreDuplicates: true },
    );
  });
  it("matches sport and container names without case or surrounding-space sensitivity", () => {
    expect(findSportContainer(" baseball ", [{ id: "match", name: " BASEBALL ", type: "binder" }])?.id).toBe("match");
  });
  it("prefers a sport binder over a same-name box", () => {
    expect(findSportContainer("Football", [...containers, { id: "binder", name: "Football", type: "binder" }])?.id).toBe("binder");
  });
  it.each([null, "Hockey", "Other"])("leaves %s cards unfiled without reading containers", async (category) => {
    expect(await addSavedCardToSportContainer({ id: "card", category })).toEqual({ containerName: null, warning: null });
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("warns without creating a missing sport binder", async () => {
    mocks.select.mockResolvedValue({ data: [], error: null });
    expect((await addSavedCardToSportContainer({ id: "card", category: "Baseball" })).warning).toContain("No unique Baseball binder or box found");
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it("does not guess between duplicate sport binders or partial-name matches", () => {
    expect(findSportContainer("Baseball", [...containers, { id: "duplicate", name: "Baseball", type: "binder" }])).toBeNull();
    expect(findSportContainer("Baseball", [{ id: "rookies", name: "Baseball rookies", type: "binder" }])).toBeNull();
  });
  it("does not use slab cases or collections as sport binders", () => {
    expect(findSportContainer("Baseball", [{ id: "slabs", name: "Baseball", type: "slab_case" }, { id: "collection", name: "Baseball", type: "collection" }])).toBeNull();
  });
  it("reports membership failures without throwing or re-saving the card", async () => {
    mocks.upsert.mockResolvedValue({ error: new Error("offline") });
    expect((await addSavedCardToSportContainer({ id: "card", category: "Baseball" })).warning).toContain("Saved to vault, but automatic sport filing failed");
    expect(mocks.from).not.toHaveBeenCalledWith("cards");
  });
  it("reports container read failures without attempting membership writes", async () => {
    mocks.select.mockResolvedValue({ data: null, error: new Error("offline") });
    expect((await addSavedCardToSportContainer({ id: "card", category: "Baseball" })).warning).toContain("Saved to vault");
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
});