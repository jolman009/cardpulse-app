import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { clearCardValue, saveCardValue } from "@/lib/card-value";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory())
      return name === "test" || name === "integrations" ? [] : sourceFiles(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("saving a card value", () => {
  it("saves the value, its note and its history entry in one database call", async () => {
    const rpc = vi.fn().mockResolvedValue({ error: null });
    const from = vi.fn();
    await saveCardValue({ rpc, from } as never, "card-1", 25, "user", null);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("save_card_value", {
      p_card_id: "card-1",
      p_value: 25,
      p_source: "user",
    });
    expect(from).not.toHaveBeenCalled();
  });

  it("reports a failed save instead of a partial one", async () => {
    const rpc = vi.fn().mockResolvedValue({ error: new Error("offline") });
    await expect(
      saveCardValue({ rpc } as never, "card-1", 25, "ai_estimate", "note"),
    ).rejects.toThrow("offline");
  });

  it("clears the value and its note together and leaves history alone", async () => {
    const eq = vi.fn().mockResolvedValue({ error: null });
    const update = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ update });
    await clearCardValue({ from } as never, "card-1");
    expect(from).toHaveBeenCalledTimes(1);
    expect(from).toHaveBeenCalledWith("cards");
    expect(update).toHaveBeenCalledWith({ estimated_value: null, value_note: null });
  });

  it("no website or phone code writes value history on its own", () => {
    const writers = sourceFiles("src").filter((path) =>
      /from\("valuations"\)\s*\.insert/.test(readFileSync(path, "utf8")),
    );
    expect(writers).toEqual([]);
  });
});
