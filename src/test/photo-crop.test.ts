import { describe, expect, it } from "vitest";
import { cameraCrop } from "@/lib/photo-crop";

describe("camera guide crop", () => {
  it("accounts for landscape camera video covering a portrait viewport", () => {
    const crop = cameraCrop(1920, 1080, { x: 0, y: 50, width: 390, height: 650 }, { x: 15, y: 123, width: 360, height: 504 });
    expect(crop.width / crop.height).toBeCloseTo(5 / 7);
    expect(crop.x).toBeCloseTo(660.923, 2);
    expect(crop.y).toBeCloseTo(121.292, 2);
    expect(crop.x + crop.width).toBeLessThan(1920);
    expect(crop.y + crop.height).toBeLessThan(1080);
  });
  it("maps an uncropped video exactly", () => {
    expect(cameraCrop(400, 600, { x: 0, y: 0, width: 400, height: 600 }, { x: 20, y: 30, width: 360, height: 504 })).toEqual({ x: 20, y: 30, width: 360, height: 504 });
  });
});