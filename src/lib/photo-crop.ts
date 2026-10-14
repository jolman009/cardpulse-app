export type CropArea = { x: number; y: number; width: number; height: number };

// Translate the on-screen guide through the video's object-cover transform.
export function cameraCrop(sourceWidth: number, sourceHeight: number, view: CropArea, guide: CropArea): CropArea {
  const scale = Math.max(view.width / sourceWidth, view.height / sourceHeight);
  const offsetX = (sourceWidth * scale - view.width) / 2;
  const offsetY = (sourceHeight * scale - view.height) / 2;
  return {
    x: (guide.x - view.x + offsetX) / scale,
    y: (guide.y - view.y + offsetY) / scale,
    width: guide.width / scale,
    height: guide.height / scale,
  };
}

export async function cropPhoto(src: string, area: CropArea): Promise<string> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Couldn't load this photo. Please try again."));
    image.src = src;
  });
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1280 / Math.max(area.width, area.height));
  canvas.width = Math.max(1, Math.round(area.width * scale));
  canvas.height = Math.max(1, Math.round(area.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Photo cropping is unavailable in this browser.");
  context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.92);
}