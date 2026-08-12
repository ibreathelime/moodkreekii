import type { Asset } from "@/lib/moodboard";

export type PinterestBoard = {
  id: string;
  name: string;
  pinCount: number;
  cover: string;
  seeds: string[];
};

/** Deterministic mock imagery — replaced by the real Pinterest API later. */
function pin(seed: string, w = 600, h = 800) {
  return `https://picsum.photos/seed/${seed}/${w}/${h}`;
}

function makeSeeds(prefix: string, count: number) {
  return Array.from({ length: count }, (_, i) => `${prefix}-${i + 1}`);
}

export const MOCK_ACCOUNT = { username: "studio.moodkreek", displayName: "Moodkreek Studio" };

export const MOCK_BOARDS: PinterestBoard[] = [
  { id: "ss26", name: "SS26 Womenswear", pinCount: 8, cover: pin("ss26-1", 400, 400), seeds: makeSeeds("ss26", 8) },
  { id: "interiors", name: "Quiet Interiors", pinCount: 6, cover: pin("interiors-1", 400, 400), seeds: makeSeeds("interiors", 6) },
  { id: "textures", name: "Textiles & Texture", pinCount: 6, cover: pin("textures-1", 400, 400), seeds: makeSeeds("textures", 6) },
  { id: "palette", name: "Colour Studies", pinCount: 5, cover: pin("palette-1", 400, 400), seeds: makeSeeds("palette", 5) },
];

const SHAPES: Array<[number, number]> = [
  [600, 800],
  [800, 600],
  [700, 700],
  [600, 900],
];

/** Simulates the Pinterest OAuth handshake. */
export function connectPinterest(): Promise<typeof MOCK_ACCOUNT> {
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_ACCOUNT), 700));
}

/** Simulates fetching the pins of a board and turns them into assets. */
export function importBoard(board: PinterestBoard): Promise<Asset[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(
        board.seeds.map((seed, i) => {
          const [width, height] = SHAPES[i % SHAPES.length]!;
          return {
            id: `pin-${board.id}-${seed}`,
            name: `${board.name} · pin ${i + 1}`,
            path: "",
            src: pin(seed, width, height),
            width,
            height,
          } satisfies Asset;
        }),
      );
    }, 500);
  });
}
