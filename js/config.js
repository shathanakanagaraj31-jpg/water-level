export const GAME_CONFIG = Object.freeze({
  // Logical 16:9 HD coordinate space used by all rendering and gameplay math
  width: 1280,
  height: 720,
  aspectRatio: 16 / 9,
  maxDpr: 2,
  maxDeltaTime: 0.05,
  tank: Object.freeze({
    x: 120,
    y: 66,
    width: 1040,
    height: 590,
    wallThickness: 36,
    floorThickness: 40,
    borderRadius: 18,
  }),
  initialWaterLevel: 0.42,
  targetWaterLevel: 0.72,
  water: Object.freeze({
    minLevel: 0,
    maxLevel: 1,
    fillRate: 0.28, // 28% of tank per second at full valve opening
    drainRate: 0.28, // 28% of tank per second at full valve opening
    precisionFactor: 0.4, // Shift held for fine control
    flowAccel: 1.8, // smooth valve open acceleration (level/s^2)
    flowDecel: 3.2, // crisp valve close deceleration (level/s^2)
    stepAmount: 0.04, // 4% per quick tap nudge
    targetTolerance: 0.02, // ±2% counts as matched
    responseSpeed: 11, // visual ramp speed for stream / drain / waves
    levelSmoothing: 12, // smooth inertial catch-up for rendered water height
  }),
  wave: Object.freeze({
    columns: 48,
    amplitude: 8,
    boostAmplitude: 6,
    frequency: 0.013,
    speed: 2.2,
    stiffness: 140,
    damping: 4.2,
    spread: 0.24,
    maxParticles: 120,
  }),
  colors: Object.freeze({
    // Cheerful sunlit aquarium backdrop
    roomTop: "#134e6f",
    roomMid: "#0d3b59",
    roomBottom: "#082438",
    tankAirTop: "#c8f2ff",
    tankAirBottom: "#67d2f2",
    tankBorder: "#38bdf8",
    wallBase: "#245778",
    wallLight: "#3b7ca3",
    wallDark: "#15374f",
    wallTrim: "#7dd3fc",
    gridLine: "rgba(255, 255, 255, 0.22)",
    waterTop: "rgba(56, 210, 255, 0.84)",
    waterMid: "rgba(2, 138, 206, 0.88)",
    waterDeep: "rgba(5, 78, 125, 0.94)",
    waterBack: "rgba(125, 232, 255, 0.45)",
    waterMidWave: "rgba(14, 165, 233, 0.56)",
    waterFoam: "rgba(232, 251, 255, 0.5)",
    waterHighlight: "rgba(240, 252, 255, 0.92)",
    sandTop: "#f7d58b",
    sandMid: "#e2b25d",
    sandDark: "#b58134",
    targetLine: "#fbbf24",
    targetMatched: "#4ade80",
    textPrimary: "#ffffff",
    textDark: "#0b2c44",
    textMuted: "#cdeeff",
  }),
});
