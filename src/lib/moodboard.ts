export type Asset = {
  id: string;
  name: string;
  src: string;
  width: number;
  height: number;
};

export type CanvasItem = {
  id: string;
  assetId: string;
  src: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
};

export type ProjectInfo = {
  name: string;
  description: string;
  collaborators: string;
  userName: string;
  userRole: string;
};

export const STORAGE_KEY = "moodboard-state-v1";

export function slugify(value: string) {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "moodboard"
  );
}

export function readImageFile(file: File): Promise<Asset> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const src = String(reader.result);
      const img = new Image();
      img.onload = () =>
        resolve({
          id: crypto.randomUUID(),
          name: file.name,
          src,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      img.onerror = () => reject(new Error("Could not decode image"));
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}
