// maps.js
export const TILE_SIZE = 64;

export const TILE = {
  FLOOR: 0,
  WALL: 1,
  CAGE: 2,
};

// Very small living room sample (12 x 8 tiles)
export const livingRoom = {
  name: "living",
  width: 12,
  height: 8,
  tiles: [
    // 0=floor, 1=wall, 2=cage
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],

  // Precompute a pixel-based cage rect to make it easy to test overlap
  cageRect: {
    x: 10 * TILE_SIZE,
    y: 1 * TILE_SIZE,
    w: 1 * TILE_SIZE,
    h: 6 * TILE_SIZE,
  },
  decorations: [
    { x: 2, y: 1, sprite: "plant" },
    { x: 3, y: 1, sprite: "plant2" },
    { x: 5, y: 2, sprite: "loveseat" },
    { x: 6, y: 3, sprite: "table" },
    { x: 4, y: 4, sprite: "chair" },
    { x: 7, y: 2, sprite: "sofa" },
    { x: 9, y: 4, sprite: "sofachair" },
  ],
};
export const diningRoom = {
  name: "dining",
  width: 12,
  height: 8,
  tiles: [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  ],
  cageRect: {
    x: 10 * 64,
    y: 1 * 64,
    w: 1 * 64,
    h: 6 * 64,
  },
  decorations: [
    { x: 3, y: 2, sprite: "table" },
    { x: 5, y: 2, sprite: "chair" },
    { x: 7, y: 2, sprite: "chair" },
  ],
};

// Reuse the walled room and its clear east-side deposit strip.
export const kitchen = {
  ...diningRoom,
  name: "kitchen",
  decorations: [
    // Worktop along the north wall, central prep island and two stools.
    { x: 3, y: 1, sprite: "table" },
    { x: 4, y: 1, sprite: "table" },
    { x: 5, y: 1, sprite: "plant2" },
    { x: 8, y: 1, sprite: "table" },
    { x: 9, y: 1, sprite: "plant" },
    { x: 4, y: 3, sprite: "table" },
    { x: 5, y: 3, sprite: "table" },
    { x: 6, y: 3, sprite: "table" },
    { x: 4, y: 4, sprite: "chair" },
    { x: 6, y: 4, sprite: "chair" },
    { x: 1, y: 5, sprite: "plant" },
  ],
};

export const bedroom = {
  ...diningRoom,
  name: "bedroom",
  decorations: [
    // Sleeping nook, bedside tables and a separate reading corner.
    { x: 3, y: 2, sprite: "table" },
    { x: 4, y: 2, sprite: "sofa" },
    { x: 5, y: 2, sprite: "loveseat" },
    { x: 6, y: 2, sprite: "table" },
    { x: 1, y: 4, sprite: "plant2" },
    { x: 3, y: 5, sprite: "table" },
    { x: 4, y: 5, sprite: "table" },
    { x: 8, y: 4, sprite: "sofachair" },
    { x: 8, y: 5, sprite: "plant" },
  ],
};
