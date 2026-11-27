export interface Crop {
  /** Fractions of the source image, 0 to 1. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export const FULL: Crop = { x: 0, y: 0, w: 1, h: 1 };
export const MAX_EDGE = 1280;

export interface Sizing {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dw: number;
  dh: number;
}

export function sizing(width: number, height: number, crop: Crop = FULL, maxEdge = MAX_EDGE): Sizing {
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const x = clamp(crop.x);
  const y = clamp(crop.y);
  const sx = Math.round(x * width);
  const sy = Math.round(y * height);
  const sw = Math.max(1, Math.round(Math.min(clamp(crop.w), 1 - x) * width));
  const sh = Math.max(1, Math.round(Math.min(clamp(crop.h), 1 - y) * height));
  const scale = Math.min(1, maxEdge / Math.max(sw, sh));
  return { sx, sy, sw, sh, dw: Math.max(1, Math.round(sw * scale)), dh: Math.max(1, Math.round(sh * scale)) };
}

export interface Jpeg {
  base64: string;
  blob: Blob;
  sha256: string;
  width: number;
  height: number;
}

/**
 * Re-encodes any photo to JPEG on this device before a model sees it. Drawing to a canvas drops
 * location and camera metadata by construction.
 */
export async function toJpeg(source: Blob, crop: Crop = FULL): Promise<Jpeg> {
  const bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
  const s = sizing(bitmap.width, bitmap.height, crop);
  const canvas = new OffscreenCanvas(s.dw, s.dh);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, s.dw, s.dh);
  ctx.drawImage(bitmap, s.sx, s.sy, s.sw, s.sh, 0, 0, s.dw, s.dh);
  bitmap.close();
  const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.85 });
  const buffer = await blob.arrayBuffer();
  return { blob, base64: toBase64(new Uint8Array(buffer)), sha256: await sha256Hex(buffer), width: s.dw, height: s.dh };
}

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export async function sha256Hex(data: ArrayBuffer | string): Promise<string> {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
