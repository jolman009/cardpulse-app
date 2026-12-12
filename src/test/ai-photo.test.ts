import { afterEach, describe, expect, it, vi } from "vitest";
import { aiPhotoDimensions, prepareAiPhoto, prepareIdentificationPhotos } from "@/lib/ai-photo";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("AI photo copies", () => {
  it("caps portrait photos at 900px without cropping", () => {
    expect(aiPhotoDimensions(1000, 1400)).toEqual({ width: 643, height: 900 });
  });
  it("caps landscape photos at 900px", () => {
    expect(aiPhotoDimensions(1280, 720)).toEqual({ width: 900, height: 506 });
  });
  it("does not upscale small photos", () => {
    expect(aiPhotoDimensions(400, 560)).toEqual({ width: 400, height: 560 });
  });
  it("rejects invalid dimensions", () => {
    expect(() => aiPhotoDimensions(0, 1280)).toThrow();
    expect(() => aiPhotoDimensions(1280, NaN)).toThrow();
  });
  function mockCanvas() {
    const drawImage = vi.fn();
    const context = { drawImage, fillRect: vi.fn(), fillStyle: "", imageSmoothingEnabled: false, imageSmoothingQuality: "" };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
    const encode = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/jpeg;base64,c21hbGw=");
    vi.stubGlobal("Image", class {
      naturalWidth = 1000;
      naturalHeight = 1400;
      onload: (() => void) | null = null;
      set src(_value: string) { queueMicrotask(() => this.onload?.()); }
    });
    return { drawImage, encode };
  }
  it("encodes a separate 900px JPEG at 0.80, keeping the source unchanged", async () => {
    const { drawImage, encode } = mockCanvas();
    const source = "data:image/jpeg;base64,b3JpZ2luYWw=";
    expect(await prepareAiPhoto(source)).toBe("data:image/jpeg;base64,c21hbGw=");
    expect(source).toBe("data:image/jpeg;base64,b3JpZ2luYWw=");
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 643, 900);
    expect(encode).toHaveBeenCalledWith("image/jpeg", 0.8);
  });
  it("prepares both sides, or keeps the optional back null", async () => {
    const { encode } = mockCanvas();
    const result = await prepareIdentificationPhotos("front", "back");
    expect(result).toEqual({ front: "data:image/jpeg;base64,c21hbGw=", back: "data:image/jpeg;base64,c21hbGw=" });
    expect(encode).toHaveBeenCalledTimes(2);
    encode.mockClear();
    expect((await prepareIdentificationPhotos("front", null)).back).toBeNull();
    expect(encode).toHaveBeenCalledTimes(1);
  });
  it("stops instead of sending the large original when decoding fails", async () => {
    vi.stubGlobal("Image", class {
      onerror: (() => void) | null = null;
      set src(_value: string) { queueMicrotask(() => this.onerror?.()); }
    });
    await expect(prepareAiPhoto("invalid")).rejects.toThrow("Couldn't prepare this photo");
  });
});