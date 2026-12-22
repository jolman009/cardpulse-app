const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/** Loads a saved card photo and inlines it; Vercel AI Gateway only documents inline images for Claude. */
export async function inspectionPhoto(url: string) {
  // "manual" makes a redirect fail the ok check below; Cloudflare Workers reject redirect: "error".
  const response = await fetch(url, { redirect: "manual" });
  if (!response.ok) throw new Error("Couldn't load your card photo — please try again.");
  const type = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!TYPES.includes(type))
    throw new Error("This photo type can't be inspected. Use a JPEG or PNG photo.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return {
    type: "image" as const,
    source: { type: "base64" as const, media_type: type, data: btoa(binary) },
  };
}
