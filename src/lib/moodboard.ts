import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_SETTINGS, type BoardSettings } from "@/lib/board-presets";

export const IMAGE_BUCKET = "moodboard-images";

const SIGNED_URL_TTL = 60 * 60 * 24 * 7; // 7 days

export type Asset = {
  id: string;
  name: string;
  /** storage path inside the moodboard-images bucket */
  path: string;
  /** resolved (signed) url for display — not persisted */
  src: string;
  width: number;
  height: number;
};

export type CanvasItem = {
  id: string;
  assetId: string;
  path: string;
  src: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  /** why this image is on the board */
  note?: string;
  /** e.g. Lighting, Outfit, Creative direction */
  noteCategory?: string;
  /** zero-based page this item lives on (multi-page boards) */
  page?: number;
};

export type ProjectInfo = {
  name: string;
  description: string;
  collaborators: string;
  userName: string;
  userRole: string;
};

export type MoodboardRow = {
  id: string;
  user_id: string;
  name: string;
  description: string;
  collaborators: string;
  user_name: string;
  user_role: string;
  thumbnail_url: string | null;
  items: unknown;
  assets: unknown;
  settings?: unknown;
  created_at: string;
  updated_at: string;
};


export const DEFAULT_INFO: ProjectInfo = {
  name: "Untitled Moodboard",
  description: "",
  collaborators: "",
  userName: "",
  userRole: "Designer",
};

export function slugify(value: string) {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "moodboard"
  );
}

function imageDimensions(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Could not decode image"));
    img.src = src;
  });
}

export async function signPath(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL);
  if (error || !data?.signedUrl) throw error ?? new Error("Could not sign image url");
  return data.signedUrl;
}

export async function signPaths(paths: string[]): Promise<Record<string, string>> {
  const unique = Array.from(new Set(paths.filter(Boolean)));
  if (!unique.length) return {};
  const { data, error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .createSignedUrls(unique, SIGNED_URL_TTL);
  if (error || !data) return {};
  const map: Record<string, string> = {};
  for (const entry of data) {
    if (entry.path && entry.signedUrl) map[entry.path] = entry.signedUrl;
  }
  return map;
}

const HEIC_RE = /\.(heic|heif)$/i;

/** True for Apple HEIC/HEIF files, which browsers cannot decode natively. */
export function isHeic(file: File) {
  return /image\/hei[cf]/i.test(file.type) || HEIC_RE.test(file.name);
}

/** True for anything we can put on a board (after conversion). */
export function isSupportedImage(file: File) {
  return file.type.startsWith("image/") || isHeic(file);
}

/** Converts HEIC/HEIF to JPEG in the browser; other files pass through. */
export async function normalizeImageFile(file: File): Promise<File> {
  if (!isHeic(file)) return file;
  const heic2any = (await import("heic2any")).default;
  const out = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.92 });
  const blob = Array.isArray(out) ? out[0]! : (out as Blob);
  return new File([blob], file.name.replace(HEIC_RE, ".jpg"), { type: "image/jpeg" });
}

/** Longest edge kept for uploaded images — plenty for print-scale export. */
const MAX_EDGE = 2200;
const COMPRESS_QUALITY = 0.82;

/**
 * Downscales large photos and re-encodes them as JPEG so boards stay light.
 * Small images, GIFs and SVGs pass through untouched.
 */
export async function compressImageFile(file: File): Promise<File> {
  if (/image\/(gif|svg\+xml)/i.test(file.type)) return file;
  if (typeof document === "undefined") return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode failed"));
      el.src = url;
    });
    const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    if (scale === 1 && file.size < 1_200_000) return file;

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", COMPRESS_QUALITY),
    );
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Uploads an image to the user's folder and returns a ready-to-use asset. */
export async function uploadAsset(input: File, userId: string): Promise<Asset> {
  const file = await compressImageFile(await normalizeImageFile(input));
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "png";
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;

  const src = await signPath(path);
  const { width, height } = await imageDimensions(src);
  return { id: crypto.randomUUID(), name: file.name, path, src, width, height };
}



type SerializedAsset = Pick<Asset, "id" | "name" | "path" | "width" | "height"> & {
  /** absolute url for externally-sourced (e.g. Pinterest) assets */
  src?: string;
};
type SerializedItem = Omit<CanvasItem, "src"> & { src?: string };

/** remote assets have no storage path, so their url is persisted instead */
const remoteSrc = (path: string, src: string) => (path ? {} : { src });

export function serializeAssets(assets: Asset[]): SerializedAsset[] {
  return assets.map(({ id, name, path, width, height, src }) => ({
    id,
    name,
    path,
    width,
    height,
    ...remoteSrc(path, src),
  }));
}

export function serializeItems(items: CanvasItem[]): SerializedItem[] {
  return items.map(({ id, assetId, path, name, x, y, width, height, z, src, note, noteCategory, page }) => ({
    id,
    assetId,
    path,
    name,
    x,
    y,
    width,
    height,
    z,
    note: note ?? "",
    noteCategory: noteCategory ?? "",
    page: page ?? 0,
    ...remoteSrc(path, src),
  }));
}

export async function hydrateBoard(row: MoodboardRow) {
  const rawAssets = (Array.isArray(row.assets) ? row.assets : []) as SerializedAsset[];
  const rawItems = (Array.isArray(row.items) ? row.items : []) as SerializedItem[];
  const urls = await signPaths([
    ...rawAssets.map((a) => a.path),
    ...rawItems.map((i) => i.path),
  ]);

  const assets: Asset[] = rawAssets.map((a) => ({ ...a, src: urls[a.path] ?? a.src ?? "" }));
  const items: CanvasItem[] = rawItems.map((i) => ({
    ...i,
    page: i.page ?? 0,
    src: urls[i.path] ?? i.src ?? "",
  }));
  const info: ProjectInfo = {
    name: row.name,
    description: row.description,
    collaborators: row.collaborators,
    userName: row.user_name,
    userRole: row.user_role,
  };
  const settings: BoardSettings = {
    ...DEFAULT_SETTINGS,
    ...((row.settings && typeof row.settings === "object" ? row.settings : {}) as Partial<BoardSettings>),
  };
  return { assets, items, info, settings };
}

