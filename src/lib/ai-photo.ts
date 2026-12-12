// Called only from scan event handlers; saved Vault photos stay untouched.
export const AI_PHOTO_MAX = 900;
export const AI_PHOTO_QUALITY = 0.8;

export function aiPhotoDimensions(width: number, height: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error("Couldn't read this photo. Please choose another photo.");
  }
  const scale = Math.min(1, AI_PHOTO_MAX / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export async function prepareAiPhoto(src: string): Promise<string> {
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Couldn't prepare this photo for identification. Please choose another photo."));
    image.src = src;
  });
  const size = aiPhotoDimensions(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Photo preparation is unavailable in this browser.");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, size.width, size.height);
  context.drawImage(image, 0, 0, size.width, size.height);
  const result = canvas.toDataURL("image/jpeg", AI_PHOTO_QUALITY);
  if (!result.startsWith("data:image/jpeg;base64,")) throw new Error("Couldn't prepare this photo for identification.");
  return result;
}

export async function prepareIdentificationPhotos(front: string, back: string | null) {
  const [aiFront, aiBack] = await Promise.all([prepareAiPhoto(front), back ? prepareAiPhoto(back) : Promise.resolve(null)]);
  return { front: aiFront, back: aiBack };
}