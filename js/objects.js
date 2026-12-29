import { GAME_CONFIG } from "./config.js";
import { LEVEL_DATA, getLevelPreset } from "./level.js";
import { sampleWaterSurfaceOffset } from "./waterSimulation.js";

/**
 * Creates the starter set of 2D object sprites for a given level.
 * Includes wooden boxes, glossy balls, heavy stones, and floating pontoon platforms.
 */
export function createLevelObjects(levelId = 1, config = GAME_CONFIG) {
  const preset = getLevelPreset(levelId);
  const { tank } = config;
  const bottom = tank.y + tank.height;
  const surfaceY = tank.y + tank.height * (1 - preset.initialWaterLevel);
  const lowLeft = LEVEL_DATA.platforms.find((p) => p.id === "low-left");
  const lowRight = LEVEL_DATA.platforms.find((p) => p.id === "low-right");
  const centerBridge = LEVEL_DATA.platforms.find((p) => p.id === "center-bridge");

  const objects = [
    // Heavy stones anchored solidly on the tank seabed and lower ledges
    {
      id: "stone-floor-1",
      type: "stone",
      buoyant: false,
      x: tank.x + 260,
      y: bottom - 31,
      baseY: bottom - 31,
      width: 66,
      height: 46,
      rotation: 0,
      mossy: true,
    },
    {
      id: "stone-floor-2",
      type: "stone",
      buoyant: false,
      x: tank.x + 690,
      y: bottom - 28,
      baseY: bottom - 28,
      width: 58,
      height: 40,
      rotation: 0.04,
      mossy: false,
      color: "#78716c",
      lightColor: "#a8a29e",
      darkColor: "#44403c",
    },
    {
      id: "stone-ledge",
      type: "stone",
      buoyant: false,
      x: lowLeft ? lowLeft.x + 76 : tank.x + 120,
      y: (lowLeft ? lowLeft.y : bottom - 104) - 21,
      baseY: (lowLeft ? lowLeft.y : bottom - 104) - 21,
      width: 54,
      height: 40,
      rotation: -0.02,
      mossy: true,
    },

    // Wooden crate resting on a platform + buoyant wooden boxes floating on the wave crest
    {
      id: "box-docked",
      type: "wooden_box",
      buoyant: false,
      x: centerBridge ? centerBridge.x + 72 : tank.x + 440,
      y: (centerBridge ? centerBridge.y : bottom - 180) - 25,
      baseY: (centerBridge ? centerBridge.y : bottom - 180) - 25,
      width: 50,
      height: 50,
      rotation: 0,
    },
    {
      id: "box-float-1",
      type: "wooden_box",
      buoyant: true,
      submergeRatio: 0.36,
      bobPhase: 0.4,
      x: tank.x + 280,
      y: surfaceY,
      width: 54,
      height: 54,
      rotation: 0,
    },
    {
      id: "box-float-2",
      type: "wooden_box",
      buoyant: true,
      submergeRatio: 0.32,
      bobPhase: 2.1,
      x: tank.x + 795,
      y: surfaceY,
      width: 46,
      height: 46,
      rotation: 0,
    },

    // Colorful glossy beach/buoy balls riding the live waves
    {
      id: "ball-coral",
      type: "ball",
      buoyant: true,
      submergeRatio: 0.25,
      bobPhase: 1.2,
      x: tank.x + 408,
      y: surfaceY,
      radius: 21,
      color: "#ff6b6b",
      secondaryColor: "#ffffff",
      accentColor: "#38bdf8",
      rotation: 0,
    },
    {
      id: "ball-gold",
      type: "ball",
      buoyant: true,
      submergeRatio: 0.22,
      bobPhase: 3.4,
      x: tank.x + 688,
      y: surfaceY,
      radius: 19,
      color: "#a855f7",
      secondaryColor: "#fef9c3",
      accentColor: "#fb923c",
      rotation: 0,
    },

    // Floating pontoon platforms rising and falling dynamically with water level
    {
      id: "float-raft-left",
      type: "floating_platform",
      buoyant: true,
      submergeRatio: 0.38,
      bobPhase: 0.9,
      x: tank.x + 545,
      y: surfaceY,
      width: 162,
      height: 30,
      floatColor: "#ff6b4a",
      floatStripe: "#fff7ed",
      rotation: 0,
    },
    {
      id: "float-raft-right",
      type: "floating_platform",
      buoyant: true,
      submergeRatio: 0.38,
      bobPhase: 2.6,
      x: lowRight ? lowRight.x + lowRight.width * 0.45 : tank.x + 890,
      y: surfaceY,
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
  } else if (preset.id === 4) {
    objects.find((o) => o.id === "ball-gold").x = tank.x + 735;
    objects.find((o) => o.id === "box-float-2").x = tank.x + 845;
  }

  return objects;
}

/**
 * Updates visual bobbing, surface tracking, and gentle wave-slope tilt for all buoyant sprites.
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

    if (!obj.buoyant) {
      if (Number.isFinite(obj.baseY)) {
        obj.y = obj.baseY;
      }
      continue;
    }

    const normX = Math.min(1, Math.max(0, (obj.x - tank.x) / tank.width));
    const sampleOffset = (xNorm) =>
      state.waterSurface
        ? sampleWaterSurfaceOffset(state.waterSurface, xNorm, state.waveTime, waveBoost)
        : 0;

    const localOffset = sampleOffset(normX);
    const leftOffset = sampleOffset(Math.max(0, normX - 0.03));
    const rightOffset = sampleOffset(Math.min(1, normX + 0.03));
    const gentleBob = Math.sin(state.worldTime * 2.1 + (obj.bobPhase || 0)) * 1.8;

    const submergeShift = halfH * (1 - (obj.submergeRatio ?? 0.3) * 2);
    const targetY = baseSurfaceY + localOffset - submergeShift + gentleBob;

    // Prevent buoyant objects from sinking through the tank floor when drained to 0%
    obj.y = Math.min(bottom - halfH - 8, Math.max(tank.y + halfH, targetY));

    // Gentle tilt matching local wave slope
    const slope = (rightOffset - leftOffset) / (tank.width * 0.06);
    const maxTilt = obj.type === "floating_platform" ? 0.09 : 0.16;
    obj.rotation = Math.max(-maxTilt, Math.min(maxTilt, slope * 0.65));
  }
}
