import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("account deletion", () => {
  it("deletes from every table that holds a collector's rows", () => {
    const types = read("../integrations/supabase/types.ts");
    const tables = types.slice(types.indexOf("Tables: {"), types.indexOf("Views: {"));
    const owned = [...tables.matchAll(/^ {6}(\w+): \{\n {8}Row: \{([\s\S]*?)\n {8}\}/gm)]
      .filter((match) => /\buser_id: string/.test(match[2]!))
      .map((match) => match[1]!);
    expect(owned).toContain("cards");

    const source = read("../lib/account-deletion.server.ts");
    for (const table of owned)
      expect(source).toContain(`admin.from("${table}").delete().eq("user_id", userId)`);
  });

  it("removes the sign-in only after the data", () => {
    const source = read("../lib/account-deletion.server.ts");
    expect(source.indexOf("auth.admin.deleteUser(userId)")).toBeGreaterThan(
      source.lastIndexOf(".delete().eq("),
    );
  });
});
