import { GAME_CONFIG } from "./config.js";
import { LEVEL_DATA, getLevelPreset } from "./level.js";
import { sampleWaterSurfaceOffset } from "./waterSimulation.js";
import { attachPhysicsProperties } from "./physics.js";

/**
 * Creates the starter set of 2D object sprites with real physical properties
 * (density < 1.0 floats; density > 1.0 sinks).
 */
export function createLevelObjects(levelId = 1, config = GAME_CONFIG) {
  const preset = getLevelPreset(levelId);
  const { tank } = config;
  const bottom = tank.y + tank.height;
  const surfaceY = tank.y + tank.height * (1 - preset.initialWaterLevel);
  const lowLeft = LEVEL_DATA.platforms.find((p) => p.id === "low-left");
  const lowRight = LEVEL_DATA.platforms.find((p) => p.id === "low-right");
  const centerBridge = LEVEL_DATA.platforms.find((p) => p.id === "center-bridge");

  // Level 1 ("Coral Bay"): easy beginner layout with fewer, clear objects
  if (preset.id === 1) {
    const beginnerObjects = [
      {
        id: "stone-floor-1",
        type: "stone",
        x: tank.x + 260,
        y: bottom - 23,
        width: 66,
        height: 46,
        rotation: 0,
        mossy: true,
      },
      {
        id: "box-float-1",
        type: "wooden_box",
        x: tank.x + 410,
        y: surfaceY,
        width: 54,
        height: 54,
        rotation: 0,
      },
      {
        id: "ball-coral",
        type: "ball",
        x: tank.x + 560,
        y: surfaceY - 8,
        radius: 22,
        color: "#ff6b6b",
        secondaryColor: "#ffffff",
        accentColor: "#38bdf8",
        rotation: 0,
      },
      {
        id: "float-raft-left",
        type: "floating_platform",
        x: tank.x + 760,
        y: surfaceY - 4,
        width: 170,
        height: 30,
        floatColor: "#14b8a6",
        floatStripe: "#f0fdfa",
        rotation: 0,
      },
    ];
    for (const obj of beginnerObjects) {
      attachPhysicsProperties(obj);
      obj.wasSubmerged = obj.y >= surfaceY;
    }
    return beginnerObjects;
  }

  const objects = [
    // Heavy stones (density 2.6 > 1.0) — sink straight through water to rest on floor/ledges
    {
      id: "stone-floor-1",
      type: "stone",
      x: tank.x + 260,
      y: bottom - 23,
      width: 66,
      height: 46,
      rotation: 0,
      mossy: true,
    },
    {
      id: "stone-floor-2",
      type: "stone",
      x: tank.x + 690,
      y: bottom - 20,
      width: 58,
      height: 40,
      rotation: 0,
      mossy: false,
      color: "#78716c",
      lightColor: "#a8a29e",
      darkColor: "#44403c",
    },
    {
      id: "stone-ledge",
      type: "stone",
      x: lowLeft ? lowLeft.x + 76 : tank.x + 120,
      y: (lowLeft ? lowLeft.y : bottom - 104) - 20,
      width: 54,
      height: 40,
      rotation: 0,
      mossy: true,
    },

    // Wooden crate resting on center bridge — lifts off and floats when water rises above it!
    {
      id: "box-docked",
      type: "wooden_box",
      x: centerBridge ? centerBridge.x + 72 : tank.x + 440,
      y: (centerBridge ? centerBridge.y : bottom - 180) - 25,
      width: 50,
      height: 50,
      rotation: 0,
    },
    {
      id: "box-float-1",
      type: "wooden_box",
      x: tank.x + 280,
      y: surfaceY,
      width: 54,
      height: 54,
      rotation: 0,
    },
    {
      id: "box-float-2",
      type: "wooden_box",
      x: tank.x + 795,
      y: surfaceY,
      width: 46,
      height: 46,
      rotation: 0,
    },

    // Lightweight glossy beach/buoy balls (density 0.32) — float high on the surface
    {
      id: "ball-coral",
      type: "ball",
      x: tank.x + 408,
      y: surfaceY - 8,
      radius: 21,
      color: "#ff6b6b",
      secondaryColor: "#ffffff",
      accentColor: "#38bdf8",
      rotation: 0,
    },
    {
      id: "ball-gold",
      type: "ball",
      x: tank.x + 688,
      y: surfaceY - 8,
      radius: 19,
      color: "#a855f7",
      secondaryColor: "#fef9c3",
      accentColor: "#fb923c",
      rotation: 0,
    },

    // Buoyant pontoon floating platforms (density 0.44) — track water height smoothly
    {
      id: "float-raft-left",
      type: "floating_platform",
      x: tank.x + 545,
      y: surfaceY - 4,
      width: 162,
      height: 30,
      floatColor: "#ff6b4a",
      floatStripe: "#fff7ed",
      rotation: 0,
    },
    {
      id: "float-raft-right",
      type: "floating_platform",
      x: lowRight ? lowRight.x + lowRight.width * 0.45 : tank.x + 890,
      y: surfaceY - 4,
      width: 138,
      height: 28,
      floatColor: "#14b8a6",
      floatStripe: "#f0fdfa",
      rotation: 0,
    },
  ];

  // Shift horizontal placement subtly per level for variety
  if (preset.id === 2) {
    objects.find((o) => o.id === "float-raft-left").x = tank.x + 510;
    objects.find((o) => o.id === "ball-coral").x = tank.x + 365;
  } else if (preset.id === 3) {
    objects.find((o) => o.id === "box-float-1").x = tank.x + 235;
    objects.find((o) => o.id === "float-raft-right").x = tank.x + 920;
    // Extra challenging objects for Level 3 ("Deep Trench")
    objects.push(
      {
        id: "stone-trench-extra",
        type: "stone",
        x: tank.x + 480,
        y: bottom - 22,
        width: 58,
        height: 44,
        rotation: 0,
        mossy: false,
        color: "#64748b",
        lightColor: "#94a3b8",
        darkColor: "#334155",
      },
      {
        id: "box-trench-extra",
        type: "wooden_box",
        x: tank.x + 625,
        y: surfaceY - 12,
        width: 48,
        height: 48,
        rotation: 0,
      }
    );
  } else if (preset.id === 4) {
    objects.find((o) => o.id === "ball-gold").x = tank.x + 735;
    objects.find((o) => o.id === "box-float-2").x = tank.x + 845;
  }

  for (const obj of objects) {
    attachPhysicsProperties(obj);
    obj.wasSubmerged = obj.y >= surfaceY;
  }

  return objects;
}

/**
 * Lightweight visual-only sync retained for tests and preview rendering.
 */
export function stepObjectsVisuals(objects, state, config = GAME_CONFIG) {
  if (!Array.isArray(objects)) return;
  const { tank } = config;
  const bottom = tank.y + tank.height;
  const visualLevel = Number.isFinite(state.displayWaterLevel)
    ? state.displayWaterLevel
    : state.waterLevel;
  const baseSurfaceY = tank.y + tank.height * (1 - visualLevel);
  const waveBoost = state.waveBoost || 0;

  for (const obj of objects) {
    const halfH = obj.radius || obj.height / 2;
    if (!obj.buoyant) continue;

    const normX = Math.min(1, Math.max(0, (obj.x - tank.x) / tank.width));
    const localOffset = state.waterSurface
      ? sampleWaterSurfaceOffset(state.waterSurface, normX, state.waveTime, waveBoost)
      : 0;
    const submergeDepth = halfH * (1 - (obj.density ?? 0.5) * 1.4);
    const targetY = baseSurfaceY + localOffset - submergeDepth;
    obj.y = Math.min(bottom - halfH, Math.max(tank.y + halfH, targetY));
  }
}
