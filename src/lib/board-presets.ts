export type Orientation = "landscape" | "portrait" | "square";

export type BoardSize = {
  id: string;
  label: string;
  orientation: Orientation;
  width: number;
  height: number;
};

export const BOARD_SIZES: BoardSize[] = [
  {
    id: "landscape-16-9",
    label: "Widescreen 16:9",
    orientation: "landscape",
    width: 1600,
    height: 900,
  },
  {
    id: "landscape-a4",
    label: "A4 Landscape",
    orientation: "landscape",
    width: 1414,
    height: 1000,
  },
  {
    id: "landscape-3-2",
    label: "Classic 3:2",
    orientation: "landscape",
    width: 1500,
    height: 1000,
  },
  { id: "square", label: "Square 1:1", orientation: "square", width: 1200, height: 1200 },
  {
    id: "portrait-a4",
    label: "A4 Portrait",
    orientation: "portrait",
    width: 1000,
    height: 1414,
  },
  {
    id: "portrait-4-5",
    label: "Print 4:5",
    orientation: "portrait",
    width: 1200,
    height: 1500,
  },
  {
    id: "portrait-story",
    label: "Story 9:16",
    orientation: "portrait",
    width: 900,
    height: 1600,
  },
];

export const DEFAULT_SIZE_ID = "landscape-16-9";

export function sizeById(id: string): BoardSize {
  return BOARD_SIZES.find((s) => s.id === id) ?? BOARD_SIZES[0]!;
}

export type BoardFont = { id: string; label: string; stack: string };

export const BOARD_FONTS: BoardFont[] = [
  { id: "syne", label: "Syne — geometric display", stack: '"Syne", sans-serif' },
  { id: "jakarta", label: "Plus Jakarta — clean sans", stack: '"Plus Jakarta Sans", sans-serif' },
  { id: "playfair", label: "Playfair — editorial serif", stack: '"Playfair Display", serif' },
  { id: "mono", label: "DM Mono — technical", stack: '"DM Mono", ui-monospace, monospace' },
  { id: "bebas", label: "Bebas — poster caps", stack: '"Bebas Neue", sans-serif' },
];

export function fontById(id: string): BoardFont {
  return BOARD_FONTS.find((f) => f.id === id) ?? BOARD_FONTS[0]!;
}

export type InfoPlacement = "none" | "top" | "bottom" | "left" | "right" | "free";

export const INFO_PLACEMENTS: { id: InfoPlacement; label: string }[] = [
  { id: "top", label: "Header band" },
  { id: "bottom", label: "Footer band" },
  { id: "left", label: "Left column" },
  { id: "right", label: "Right column" },
  { id: "free", label: "Floating card" },
  { id: "none", label: "Hidden" },
];

export type LayoutStructure =
  | "collage"
  | "grid-2x2"
  | "grid-3x3"
  | "grid-3x4"
  | "grid-4x3"
  | "grid-2x4"
  | "grid-4x4"
  | "masonry"
  | "hero"
  | "strip";

export const LAYOUT_STRUCTURES: { id: LayoutStructure; label: string; hint: string }[] = [
  { id: "collage", label: "Overlapping collage", hint: "Editorial, varied scales" },
  { id: "masonry", label: "Masonry columns", hint: "Aspect ratios kept" },
  { id: "hero", label: "Hero + supporting", hint: "One feature image" },
  { id: "strip", label: "Filmstrip rows", hint: "Even horizontal bands" },
  { id: "grid-2x2", label: "Grid 2 × 2", hint: "" },
  { id: "grid-2x4", label: "Grid 2 × 4", hint: "" },
  { id: "grid-3x3", label: "Grid 3 × 3", hint: "" },
  { id: "grid-3x4", label: "Grid 3 × 4", hint: "" },
  { id: "grid-4x3", label: "Grid 4 × 3", hint: "" },
  { id: "grid-4x4", label: "Grid 4 × 4", hint: "" },
];

/** How per-image "why I added this" notes appear on the board. */
export type NotesDisplay = "off" | "caption" | "legend";

export const NOTES_DISPLAYS: { id: NotesDisplay; label: string; hint: string }[] = [
  { id: "off", label: "Hidden", hint: "Notes stay in the editor only" },
  { id: "caption", label: "Captions", hint: "Small label on each image" },
  { id: "legend", label: "Numbered legend", hint: "Badges + list in the info block" },
];

export const NOTE_CATEGORIES = [
  "Photography",
  "Theme",
  "Art direction",
  "Lighting",
  "Colour",
  "Outfit / styling",
  "Set & location",
  "Texture",
  "Typography",
  "Creative direction",
  "Reference",
] as const;

export type BoardSettings = {
  sizeId: string;
  fontId: string;
  infoPlacement: InfoPlacement;
  infoX: number;
  infoY: number;
  notesDisplay: NotesDisplay;
  /** number of pages in the board */
  pageCount: number;
};

export const DEFAULT_SETTINGS: BoardSettings = {
  sizeId: DEFAULT_SIZE_ID,
  fontId: "syne",
  infoPlacement: "bottom",
  infoX: 64,
  infoY: 64,
  notesDisplay: "caption",
  pageCount: 1,
};

export const INFO_BAND = 170;
export const INFO_COLUMN = 320;
export const INFO_CARD_WIDTH = 340;

/** Region of the board available for images, given the info placement. */
export function contentArea(width: number, height: number, placement: InfoPlacement) {
  switch (placement) {
    case "top":
      return { x: 0, y: INFO_BAND, width, height: height - INFO_BAND };
    case "bottom":
      return { x: 0, y: 0, width, height: height - INFO_BAND };
    case "left":
      return { x: INFO_COLUMN, y: 0, width: width - INFO_COLUMN, height };
    case "right":
      return { x: 0, y: 0, width: width - INFO_COLUMN, height };
    default:
      return { x: 0, y: 0, width, height };
  }
}
