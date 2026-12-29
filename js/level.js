import { GAME_CONFIG } from "./config.js";

const { x, y, width, height, wallThickness, floorThickness } = GAME_CONFIG.tank;
const right = x + width;
const bottom = y + height;

/**
 * Tank wall rectangles in logical coordinates (ready for collision physics).
 */
export const TANK_WALLS = Object.freeze([
  Object.freeze({ id: "left", x: x - wallThickness, y: y - 8, width: wallThickness, height: height + floorThickness + 8 }),
  Object.freeze({ id: "right", x: right, y: y - 8, width: wallThickness, height: height + floorThickness + 8 }),
  Object.freeze({ id: "bottom", x: x - wallThickness, y: bottom, width: width + wallThickness * 2, height: floorThickness }),
]);

/**
 * Solid colorful platforms inside the tank (strictly inside tank bounds).
 */
export const TANK_PLATFORMS = Object.freeze([
  Object.freeze({
    id: "low-left",
    x: 165,
    y: 552,
    width: 220,
    height: 26,
    style: "coral",
    bodyColor: "#337599",
    bodyDark: "#1d4b66",
    capColor: "#ff7f7a",
    accentColor: "#ffd166",
  }),
  Object.freeze({
    id: "low-right",
    x: 880,
    y: 536,
    width: 230,
    height: 26,
    style: "moss",
    bodyColor: "#35788f",
    bodyDark: "#1d4d5e",
    capColor: "#4ade80",
    accentColor: "#a7f3d0",
  }),
  Object.freeze({
    id: "center-bridge",
    x: 490,
    y: 472,
    width: 280,
    height: 26,
    style: "sandstone",
    bodyColor: "#d9924c",
    bodyDark: "#995c26",
    capColor: "#fde047",
    accentColor: "#fef08a",
  }),
  Object.freeze({
    id: "mid-left",
    x: 205,
    y: 368,
    width: 210,
    height: 24,
    style: "reef",
    bodyColor: "#4e6eb5",
    bodyDark: "#2d4375",
    capColor: "#c084fc",
    accentColor: "#f0abfc",
  }),
  Object.freeze({
    id: "mid-right",
    x: 835,
    y: 344,
    width: 235,
    height: 24,
    style: "amber",
    bodyColor: "#428599",
    bodyDark: "#235161",
    capColor: "#fb923c",
    accentColor: "#fed7aa",
  }),
  Object.freeze({
    id: "upper-center",
    x: 505,
    y: 248,
    width: 250,
    height: 24,
    style: "mint",
    bodyColor: "#2d7d8a",
    bodyDark: "#1a4e57",
    capColor: "#2dd4bf",
    accentColor: "#99f6e4",
  }),
]);

/**
 * Deterministic underwater decorations anchored to tank floor or platforms.
 */
export const UNDERWATER_DECORATIONS = Object.freeze({
  seaweed: Object.freeze([
    { x: 150, baseY: bottom - 8, height: 118, blades: 3, color: "#22c55e", highlight: "#86efac", phase: 0.2 },
    { x: 242, baseY: 552, height: 74, blades: 2, color: "#10b981", highlight: "#6ee7b7", phase: 1.4 },
    { x: 432, baseY: bottom - 6, height: 136, blades: 3, color: "#16a34a", highlight: "#4ade80", phase: 2.3 },
    { x: 560, baseY: 472, height: 58, blades: 2, color: "#14b8a6", highlight: "#5eead4", phase: 3.1 },
    { x: 752, baseY: bottom - 8, height: 148, blades: 3, color: "#22c55e", highlight: "#86efac", phase: 0.9 },
    { x: 965, baseY: 536, height: 68, blades: 2, color: "#10b981", highlight: "#6ee7b7", phase: 4.0 },
    { x: 1118, baseY: bottom - 10, height: 126, blades: 3, color: "#059669", highlight: "#34d399", phase: 2.7 },
  ]),
  corals: Object.freeze([
    { type: "branch", x: 196, baseY: bottom - 10, scale: 1.0, color: "#ff6b6b", highlight: "#ffb3b3" },
    { type: "brain", x: 356, baseY: bottom - 6, scale: 0.95, color: "#f472b6", highlight: "#fbcfe8" },
    { type: "branch", x: 525, baseY: bottom - 12, scale: 1.15, color: "#fb923c", highlight: "#fed7aa" },
    { type: "anemone", x: 645, baseY: bottom - 8, scale: 1.0, color: "#c084fc", highlight: "#f5d0fe" },
    { type: "brain", x: 842, baseY: bottom - 10, scale: 1.05, color: "#fb7185", highlight: "#fecdd3" },
    { type: "branch", x: 1038, baseY: bottom - 8, scale: 0.95, color: "#a78bfa", highlight: "#ddd6fe" },
    // Small corals sitting on submerged platforms
    { type: "anemone", x: 325, baseY: 552, scale: 0.65, color: "#f97316", highlight: "#ffedd5" },
    { type: "branch", x: 705, baseY: 472, scale: 0.62, color: "#ec4899", highlight: "#fce7f3" },
  ]),
  starfish: Object.freeze([
    { x: 295, y: bottom - 12, radius: 13, color: "#fb7185", rotation: -0.2 },
    { x: 695, y: bottom - 10, radius: 15, color: "#f59e0b", rotation: 0.35 },
    { x: 928, y: bottom - 11, radius: 12, color: "#ff6b6b", rotation: -0.4 },
  ]),
  shells: Object.freeze([
    { x: 478, y: bottom - 9, size: 12, color: "#fde68a" },
    { x: 802, y: bottom - 9, size: 11, color: "#fbcfe8" },
  ]),
  pebbles: Object.freeze([
    { x: 170, y: bottom - 5, rx: 14, ry: 6, color: "#8da2b5" },
    { x: 270, y: bottom - 4, rx: 10, ry: 5, color: "#94a3b8" },
    { x: 398, y: bottom - 5, rx: 16, ry: 7, color: "#7c93a6" },
    { x: 590, y: bottom - 4, rx: 13, ry: 6, color: "#94a3b8" },
    { x: 730, y: bottom - 5, rx: 15, ry: 6, color: "#6e879c" },
    { x: 895, y: bottom - 4, rx: 11, ry: 5, color: "#8da2b5" },
    { x: 1005, y: bottom - 5, rx: 18, ry: 7, color: "#7c93a6" },
    { x: 1085, y: bottom - 4, rx: 12, ry: 5, color: "#94a3b8" },
  ]),
  bubbles: Object.freeze([
    { x: 172, radius: 6, speed: 34, drift: 9, offset: 0.1 },
    { x: 235, radius: 4, speed: 28, drift: 6, offset: 0.45 },
    { x: 340, radius: 7, speed: 38, drift: 11, offset: 0.72 },
    { x: 445, radius: 5, speed: 31, drift: 8, offset: 0.28 },
    { x: 540, radius: 8, speed: 36, drift: 12, offset: 0.85 },
    { x: 648, radius: 4, speed: 26, drift: 7, offset: 0.14 },
    { x: 760, radius: 6, speed: 35, drift: 10, offset: 0.56 },
    { x: 862, radius: 5, speed: 30, drift: 8, offset: 0.92 },
    { x: 968, radius: 7, speed: 37, drift: 10, offset: 0.34 },
    { x: 1072, radius: 5, speed: 29, drift: 7, offset: 0.67 },
    { x: 1126, radius: 4, speed: 33, drift: 6, offset: 0.08 },
  ]),
  fish: Object.freeze([
    { baseX: 250, yOffset: 0.72, size: 13, speed: 38, direction: 1, color: "#fbbf24", finColor: "#fb7185", phase: 0.4 },
    { baseX: 620, yOffset: 0.52, size: 15, speed: 30, direction: -1, color: "#fb7185", finColor: "#fde047", phase: 1.8 },
    { baseX: 900, yOffset: 0.38, size: 11, speed: 44, direction: 1, color: "#f97316", finColor: "#fef08a", phase: 2.9 },
    { baseX: 430, yOffset: 0.26, size: 10, speed: 34, direction: -1, color: "#34d399", finColor: "#a7f3d0", phase: 4.1 },
    { baseX: 780, yOffset: 0.64, size: 12, speed: 42, direction: -1, color: "#f472b6", finColor: "#fbcfe8", phase: 5.0 },
  ]),
});

export const LEVEL_PRESETS = Object.freeze([
  Object.freeze({
    id: 1,
    name: "Coral Bay",
    difficulty: "Easy",
    initialWaterLevel: 0.4,
    targetWaterLevel: 0.7,
    maxMoves: 15,
    accent: "#2dd4bf",
    hint: "Raise the water to 70% to float the crate and ball.",
  }),
  Object.freeze({
    id: 2,
    name: "Sunlit Reef",
    difficulty: "Normal",
    initialWaterLevel: 0.3,
    targetWaterLevel: 0.65,
    maxMoves: 10,
    accent: "#38bdf8",
  }),
  Object.freeze({
    id: 3,
    name: "Deep Trench",
    difficulty: "Hard",
    initialWaterLevel: 0.22,
    targetWaterLevel: 0.8,
    maxMoves: 8,
    accent: "#c084fc",
  }),
  Object.freeze({
    id: 4,
    name: "Tide Surge",
    difficulty: "Expert",
    initialWaterLevel: 0.58,
    targetWaterLevel: 0.88,
    maxMoves: 7,
    accent: "#fb923c",
  }),
]);

export function getLevelPreset(levelId) {
  return LEVEL_PRESETS.find((lvl) => lvl.id === Number(levelId)) || LEVEL_PRESETS[0];
}

/**
 * Additional platforms and solid obstacles introduced in Level 2 ("Sunlit Reef") and higher.
 */
export const LEVEL_2_OBSTACLES = Object.freeze([
  Object.freeze({
    id: "reef-baffle-mid",
    x: 622,
    y: 298,
    width: 28,
    height: 150,
    style: "obstacle",
    bodyColor: "#475569",
    bodyDark: "#1e293b",
    capColor: "#f59e0b",
    accentColor: "#fde68a",
  }),
  Object.freeze({
    id: "reef-step-right",
    x: 915,
    y: 230,
    width: 175,
    height: 22,
    style: "coral",
    bodyColor: "#0f766e",
    bodyDark: "#134e4a",
    capColor: "#2dd4bf",
    accentColor: "#99f6e4",
  }),
]);

/**
 * Additional challenging obstacles introduced in Level 3 ("Deep Trench").
 */
export const LEVEL_3_OBSTACLES = Object.freeze([
  Object.freeze({
    id: "trench-gate-left",
    x: 420,
    y: 250,
    width: 26,
    height: 155,
    style: "obstacle",
    bodyColor: "#6d28d9",
    bodyDark: "#3b0764",
    capColor: "#c084fc",
    accentColor: "#f0abfc",
  }),
  Object.freeze({
    id: "trench-gate-right",
    x: 805,
    y: 250,
    width: 26,
    height: 155,
    style: "obstacle",
    bodyColor: "#6d28d9",
    bodyDark: "#3b0764",
    capColor: "#c084fc",
    accentColor: "#f0abfc",
  }),
  Object.freeze({
    id: "trench-cap-top",
    x: 540,
    y: 162,
    width: 185,
    height: 20,
    style: "coral",
    bodyColor: "#334155",
    bodyDark: "#0f172a",
    capColor: "#f43f5e",
    accentColor: "#fda4af",
  }),
]);

/**
 * Returns the active solid platforms & obstacles for a given level.
 * Optionally accepts worldTime to animate moving obstacles in Level 2+.
 */
export function getLevelPlatforms(levelId = 1, worldTime = 0) {
  const id = Number(levelId);
  if (id >= 3) {
    const swayA = Math.sin(worldTime * 1.45) * 56;
    const swayB = -swayA;
    const movingL2 = LEVEL_2_OBSTACLES.map((obs) =>
      obs.id === "reef-baffle-mid" ? { ...obs, y: obs.y + swayA * 0.65 } : obs
    );
    const movingL3 = LEVEL_3_OBSTACLES.map((obs) => {
      if (obs.id === "trench-gate-left") return { ...obs, y: obs.y + swayA };
      if (obs.id === "trench-gate-right") return { ...obs, y: obs.y + swayB };
      return obs;
    });
    return Object.freeze([...TANK_PLATFORMS, ...movingL2, ...movingL3]);
  }
  if (id >= 2) {
    const swayY = Math.sin(worldTime * 1.15) * 42;
    const movingObstacles = LEVEL_2_OBSTACLES.map((obs) =>
      obs.id === "reef-baffle-mid"
        ? { ...obs, y: obs.y + swayY }
        : obs
    );
    return Object.freeze([...TANK_PLATFORMS, ...movingObstacles]);
  }
  return TANK_PLATFORMS;
}

export const LEVEL_DATA = Object.freeze({
  bounds: Object.freeze({ x, y, width, height, right, bottom, wallThickness, floorThickness }),
  walls: TANK_WALLS,
  platforms: TANK_PLATFORMS,
  decorations: UNDERWATER_DECORATIONS,
  presets: LEVEL_PRESETS,
});
