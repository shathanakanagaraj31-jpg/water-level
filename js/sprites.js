function drawRoundedRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

/**
 * Draws a detailed wooden crate sprite centered at (0, 0).
 */
export function drawWoodenBox(ctx, obj) {
  const w = obj.width;
  const h = obj.height;
  const hw = w / 2;
  const hh = h / 2;
  const frame = Math.max(6, Math.min(w, h) * 0.14);

  // Soft shadow underneath
  ctx.fillStyle = "rgba(4, 24, 42, 0.25)";
  drawRoundedRectPath(ctx, -hw + 2, -hh + 5, w, h, 5);
  ctx.fill();

  // Inner plank base gradient
  const plankGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
  plankGrad.addColorStop(0, obj.lightColor || "#e4aa64");
  plankGrad.addColorStop(0.55, obj.color || "#c7833f");
  plankGrad.addColorStop(1, obj.darkColor || "#8f5622");
  ctx.fillStyle = plankGrad;
  drawRoundedRectPath(ctx, -hw, -hh, w, h, 5);
  ctx.fill();

  // Horizontal inner slat lines & wood grain hints
  ctx.strokeStyle = "rgba(82, 42, 10, 0.38)";
  ctx.lineWidth = 1.5;
  for (let row = -hh + h / 3; row < hh - 4; row += h / 3) {
    ctx.beginPath();
    ctx.moveTo(-hw + frame, row);
    ctx.lineTo(hw - frame, row);
    ctx.stroke();
  }

  // Diagonal wooden cross-brace
  ctx.save();
  ctx.beginPath();
  ctx.rect(-hw + frame * 0.7, -hh + frame * 0.7, w - frame * 1.4, h - frame * 1.4);
  ctx.clip();
  ctx.strokeStyle = "#d9984f";
  ctx.lineWidth = Math.max(5, Math.min(w, h) * 0.13);
  ctx.beginPath();
  ctx.moveTo(-hw, hh);
  ctx.lineTo(hw, -hh);
  ctx.stroke();
  ctx.strokeStyle = "rgba(74, 38, 10, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-hw + frame * 0.85, -hh + frame * 0.85, w - frame * 1.7, h - frame * 1.7);
  ctx.restore();

  // Outer beveled wooden frame
  ctx.strokeStyle = "#7a4417";
  ctx.lineWidth = frame * 0.9;
  drawRoundedRectPath(ctx, -hw + frame * 0.45, -hh + frame * 0.45, w - frame * 0.9, h - frame * 0.9, 4);
  ctx.stroke();

  // Bright frame face highlight
  ctx.strokeStyle = "#f2c17e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-hw + 4, -hh + 2.5);
  ctx.lineTo(hw - 4, -hh + 2.5);
  ctx.stroke();

  // Corner iron brackets / nail rivets
  const inset = frame * 0.52;
  const corners = [
    [-hw + inset, -hh + inset],
    [hw - inset, -hh + inset],
    [-hw + inset, hh - inset],
    [hw - inset, hh - inset],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2, frame * 0.25), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.arc(cx - 0.6, cy - 0.6, Math.max(0.8, frame * 0.1), 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp outer outline
  ctx.strokeStyle = "rgba(38, 20, 6, 0.72)";
  ctx.lineWidth = 1.75;
  drawRoundedRectPath(ctx, -hw, -hh, w, h, 5);
  ctx.stroke();
}

/**
 * Draws a glossy colorful beach/buoy ball sprite centered at (0, 0).
 */
export function drawBall(ctx, obj) {
  const r = obj.radius;
  const primary = obj.color || "#ff6b6b";
  const secondary = obj.secondaryColor || "#ffffff";
  const accent = obj.accentColor || "#fde047";

  // Soft shadow
  ctx.fillStyle = "rgba(4, 24, 42, 0.22)";
  ctx.beginPath();
  ctx.arc(2, 4, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  // Base white/cream sphere fill
  ctx.fillStyle = secondary;
  ctx.fillRect(-r, -r, r * 2, r * 2);

  // Curved beach-ball color panels
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.9);
  ctx.quadraticCurveTo(-r * 0.95, 0, 0, r * 0.9);
  ctx.lineTo(-r, r);
  ctx.lineTo(-r, -r);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.9);
  ctx.quadraticCurveTo(r * 0.95, 0, 0, r * 0.9);
  ctx.lineTo(r, r);
  ctx.lineTo(r, -r);
  ctx.closePath();
  ctx.fill();

  // Center spherical shading overlay
  const shadeGrad = ctx.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.1, 0, 0, r * 1.15);
  shadeGrad.addColorStop(0, "rgba(255, 255, 255, 0.42)");
  shadeGrad.addColorStop(0.55, "rgba(255, 255, 255, 0)");
  shadeGrad.addColorStop(1, "rgba(7, 29, 48, 0.38)");
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(-r, -r, r * 2, r * 2);

  // Valve cap / center button
  ctx.fillStyle = "#fef08a";
  ctx.beginPath();
  ctx.arc(0, -r * 0.12, Math.max(3, r * 0.19), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(15, 23, 42, 0.45)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Crisp glossy specular dot
  ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.34, -r * 0.38, r * 0.22, r * 0.12, -0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Outer rim stroke
  ctx.strokeStyle = "rgba(10, 32, 52, 0.65)";
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
}

/**
 * Draws a heavy faceted stone/boulder sprite centered at (0, 0).
 */
export function drawStone(ctx, obj) {
  const hw = obj.width / 2;
  const hh = obj.height / 2;

  const traceRock = (ox = 0, oy = 0) => {
    ctx.beginPath();
    ctx.moveTo(-hw * 0.72 + ox, -hh * 0.86 + oy);
    ctx.lineTo(hw * 0.08 + ox, -hh + oy);
    ctx.lineTo(hw * 0.78 + ox, -hh * 0.68 + oy);
    ctx.lineTo(hw + ox, hh * 0.18 + oy);
    ctx.lineTo(hw * 0.68 + ox, hh * 0.94 + oy);
    ctx.lineTo(-hw * 0.76 + ox, hh * 0.94 + oy);
    ctx.lineTo(-hw + ox, hh * 0.26 + oy);
    ctx.closePath();
  };

  // Contact shadow
  ctx.fillStyle = "rgba(4, 22, 38, 0.3)";
  traceRock(3, 5);
  ctx.fill();

  // Main rock gradient
  const rockGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
  rockGrad.addColorStop(0, obj.lightColor || "#94a3b8");
  rockGrad.addColorStop(0.55, obj.color || "#64748b");
  rockGrad.addColorStop(1, obj.darkColor || "#334155");
  ctx.fillStyle = rockGrad;
  traceRock();
  ctx.fill();

  ctx.save();
  traceRock();
  ctx.clip();

  // Top sunlit facet
  ctx.fillStyle = "rgba(226, 232, 240, 0.32)";
  ctx.beginPath();
  ctx.moveTo(-hw * 0.8, -hh * 0.9);
  ctx.lineTo(hw * 0.12, -hh);
  ctx.lineTo(hw * 0.75, -hh * 0.6);
  ctx.lineTo(hw * 0.15, -hh * 0.18);
  ctx.lineTo(-hw * 0.55, -hh * 0.12);
  ctx.closePath();
  ctx.fill();

  // Deep bottom-right facet shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.3)";
  ctx.beginPath();
  ctx.moveTo(hw * 0.15, -hh * 0.18);
  ctx.lineTo(hw * 1.1, hh * 0.1);
  ctx.lineTo(hw, hh);
  ctx.lineTo(-hw * 0.2, hh);
  ctx.closePath();
  ctx.fill();

  // Subtle crack line
  ctx.strokeStyle = "rgba(15, 23, 42, 0.4)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-hw * 0.1, -hh * 0.5);
  ctx.lineTo(hw * 0.08, -hh * 0.08);
  ctx.lineTo(-hw * 0.06, hh * 0.34);
  ctx.stroke();

  // Optional green moss cap for visual warmth
  if (obj.mossy !== false) {
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.ellipse(-hw * 0.12, -hh * 0.82, hw * 0.5, hh * 0.22, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#16a34a";
    ctx.beginPath();
    ctx.ellipse(hw * 0.22, -hh * 0.72, hw * 0.28, hh * 0.16, 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Crisp outer rock outline
  ctx.strokeStyle = "rgba(15, 23, 42, 0.75)";
  ctx.lineWidth = 2;
  traceRock();
  ctx.stroke();
}

/**
 * Draws a buoyant pontoon floating platform sprite centered at (0, 0).
 */
export function drawFloatingPlatform(ctx, obj) {
  const w = obj.width;
  const h = obj.height;
  const hw = w / 2;
  const hh = h / 2;
  const deckHeight = h * 0.54;
  const pontoonRadius = h * 0.38;
  const pontoonY = hh - pontoonRadius * 0.78;
  const floatColor = obj.floatColor || "#ff7f50";
  const floatStripe = obj.floatStripe || "#fff7ed";

  // Soft water shadow below pontoon
  ctx.fillStyle = "rgba(3, 24, 42, 0.25)";
  drawRoundedRectPath(ctx, -hw + 4, -hh + 6, w - 8, h, 10);
  ctx.fill();

  // Dual colorful pontoon floats underneath the wooden deck
  const floatOffsets = [-hw + w * 0.18, hw - w * 0.18];
  for (const fx of floatOffsets) {
    const fw = Math.min(48, w * 0.26);
    ctx.fillStyle = floatColor;
    drawRoundedRectPath(ctx, fx - fw / 2, pontoonY - pontoonRadius, fw, pontoonRadius * 2, pontoonRadius);
    ctx.fill();

    // Bright buoy stripe
    ctx.fillStyle = floatStripe;
    ctx.fillRect(fx - fw * 0.14, pontoonY - pontoonRadius + 1, fw * 0.28, pontoonRadius * 2 - 2);

    // Top float shine
    ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
    drawRoundedRectPath(ctx, fx - fw * 0.36, pontoonY - pontoonRadius * 0.72, fw * 0.72, pontoonRadius * 0.45, 4);
    ctx.fill();

    ctx.strokeStyle = "rgba(30, 20, 14, 0.68)";
    ctx.lineWidth = 1.6;
    drawRoundedRectPath(ctx, fx - fw / 2, pontoonY - pontoonRadius, fw, pontoonRadius * 2, pontoonRadius);
    ctx.stroke();
  }

  // Lashed wooden deck plank top
  const deckGrad = ctx.createLinearGradient(0, -hh, 0, -hh + deckHeight);
  deckGrad.addColorStop(0, obj.deckLight || "#f4c078");
  deckGrad.addColorStop(0.55, obj.deckColor || "#cf8a42");
  deckGrad.addColorStop(1, obj.deckDark || "#945b22");
  ctx.fillStyle = deckGrad;
  drawRoundedRectPath(ctx, -hw, -hh, w, deckHeight, 6);
  ctx.fill();

  // Individual deck plank seams
  ctx.strokeStyle = "rgba(74, 38, 10, 0.42)";
  ctx.lineWidth = 1.4;
  const plankCount = Math.max(4, Math.round(w / 28));
  for (let i = 1; i < plankCount; i++) {
    const px = -hw + (w * i) / plankCount;
    ctx.beginPath();
    ctx.moveTo(px, -hh + 1);
    ctx.lineTo(px, -hh + deckHeight - 1);
    ctx.stroke();
  }

  // Rope/metal tie straps anchoring deck to floats
  for (const fx of floatOffsets) {
    ctx.fillStyle = "#fde68a";
    ctx.fillRect(fx - 4, -hh - 1, 8, deckHeight + 4);
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(fx - 4, -hh - 1, 8, deckHeight + 4);
  }

  // Crisp top sunlight edge highlight
  ctx.fillStyle = "rgba(255, 248, 220, 0.62)";
  drawRoundedRectPath(ctx, -hw + 6, -hh + 1.5, w - 12, 3.5, 2);
  ctx.fill();

  // Deck outer outline
  ctx.strokeStyle = "rgba(44, 22, 6, 0.72)";
  ctx.lineWidth = 1.75;
  drawRoundedRectPath(ctx, -hw, -hh, w, deckHeight, 6);
  ctx.stroke();
}

/**
 * Unified sprite renderer applying transform, underwater tint, and type dispatch.
 */
export function drawSprite(ctx, obj, surfaceY = Infinity) {
  ctx.save();
  ctx.translate(obj.x, obj.y);
  ctx.rotate(obj.rotation || 0);

  switch (obj.type) {
    case "wooden_box":
      drawWoodenBox(ctx, obj);
      break;
    case "ball":
      drawBall(ctx, obj);
      break;
    case "stone":
      drawStone(ctx, obj);
      break;
    case "floating_platform":
      drawFloatingPlatform(ctx, obj);
      break;
    default:
      break;
  }

  // Subtle aquatic sheen when the object sits underwater
  if (obj.y > surfaceY + 8) {
    ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
    const rx = obj.radius || obj.width / 2;
    const ry = obj.radius || obj.height / 2;
    drawRoundedRectPath(ctx, -rx, -ry, rx * 2, ry * 2, obj.type === "ball" ? rx : 6);
    ctx.fill();
  }

  // Highlight ring and density pill while dragging an object to inspect float/sink behavior
  if (obj.isDragged) {
    const rx = (obj.radius || obj.width / 2) + 4;
    const ry = (obj.radius || obj.height / 2) + 4;
    ctx.strokeStyle = obj.buoyant ? "#4ade80" : "#fb923c";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    drawRoundedRectPath(ctx, -rx, -ry, rx * 2, ry * 2, obj.type === "ball" ? rx : 8);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.rotate(-(obj.rotation || 0));
    const label = `${obj.buoyant ? "FLOATS" : "SINKS"} · ${(obj.density ?? 1).toFixed(2)}`;
    ctx.font = '700 11px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const pillW = ctx.measureText(label).width + 14;
    ctx.fillStyle = "rgba(6, 24, 41, 0.88)";
    drawRoundedRectPath(ctx, -pillW / 2, -ry - 24, pillW, 18, 9);
    ctx.fill();
    ctx.fillStyle = obj.buoyant ? "#86efac" : "#fdba74";
    ctx.fillText(label, 0, -ry - 15);
  }

  ctx.restore();
}
