import { describe, expect, it } from "vitest";
import { oauthReturnPath } from "@/lib/oauth-return-path";

describe("oauthReturnPath", () => {
  it("preserves a same-origin consent path, query and fragment", () => {
    expect(oauthReturnPath("/.lovable/oauth/consent?authorization_id=abc123#approve")).toBe(
      "/.lovable/oauth/consent?authorization_id=abc123#approve",
    );
  });

  it("rejects absolute and network-path redirects", () => {
    expect(oauthReturnPath("https://outside.invalid/steal")).toBe("/");
    expect(oauthReturnPath("//outside.invalid/steal")).toBe("/");
  });

  it("rejects backslash and control-character bypasses", () => {
    expect(oauthReturnPath("/\\outside.invalid/steal")).toBe("/");
    expect(oauthReturnPath("/safe\u0000/unsafe")).toBe("/");
  });

  it("rejects missing and non-string values", () => {
    expect(oauthReturnPath(undefined)).toBe("/");
    expect(oauthReturnPath(42)).toBe("/");
  });
});
