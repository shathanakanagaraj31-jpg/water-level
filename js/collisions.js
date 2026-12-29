import { GAME_CONFIG } from "./config.js";
import { LEVEL_DATA } from "./level.js";

function getShape(obj) {
  if (Number.isFinite(obj.radius) && obj.radius > 0) {
    return {
      kind: "circle",
      radius: obj.radius,
      halfW: obj.radius,
      halfH: obj.radius,
    };
  }
  const halfW = (obj.width || 40) / 2;
  const halfH = (obj.height || 40) / 2;
  return { kind: "box", halfW, halfH };
}

function getInvMass(obj) {
  if (obj.isDragged) return 0;
  const mass = Number.isFinite(obj.mass) && obj.mass > 0 ? obj.mass : 1;
  return 1 / mass;
}

/**
 * Computes MTV (normal + penetration depth + contact point) between two dynamic sprites.
 * Normal points from A toward B. Returns null if not colliding.
 */
export function detectObjectPairCollision(a, b) {
  const sa = getShape(a);
  const sb = getShape(b);

  if (sa.kind === "circle" && sb.kind === "circle") {
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    let distSq = dx * dx + dy * dy;
    const minDist = sa.radius + sb.radius;
    if (distSq >= minDist * minDist) return null;

    if (distSq < 1e-8) {
      dx = 1;
      dy = 0;
      distSq = 1;
    }
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    return {
      nx,
      ny,
      depth: minDist - dist,
      contactX: a.x + nx * sa.radius,
      contactY: a.y + ny * sa.radius,
    };
  }

  if (sa.kind === "circle" && sb.kind === "box") {
    return detectCircleVsRect(a, sa.radius, b.x - sb.halfW, b.y - sb.halfH, sb.halfW * 2, sb.halfH * 2, 1);
  }

  if (sa.kind === "box" && sb.kind === "circle") {
    return detectCircleVsRect(b, sb.radius, a.x - sa.halfW, a.y - sa.halfH, sa.halfW * 2, sa.halfH * 2, -1);
  }

  // AABB vs AABB minimum translation vector
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const overlapX = sa.halfW + sb.halfW - Math.abs(dx);
  if (overlapX <= 0) return null;
  const overlapY = sa.halfH + sb.halfH - Math.abs(dy);
  if (overlapY <= 0) return null;

  if (overlapX < overlapY) {
    const nx = dx >= 0 ? 1 : -1;
    return {
      nx,
      ny: 0,
      depth: overlapX,
      contactX: a.x + nx * sa.halfW,
      contactY: (a.y + b.y) * 0.5,
    };
  }

  const ny = dy >= 0 ? 1 : -1;
  return {
    nx: 0,
    ny,
    depth: overlapY,
    contactX: (a.x + b.x) * 0.5,
    contactY: a.y + ny * sa.halfH,
  };
}

function detectCircleVsRect(circle, radius, rx, ry, rw, rh, normalSign = 1) {
  const closestX = Math.max(rx, Math.min(circle.x, rx + rw));
  const closestY = Math.max(ry, Math.min(circle.y, ry + rh));
  const dx = closestX - circle.x;
  const dy = closestY - circle.y;
  const distSq = dx * dx + dy * dy;

  if (distSq >= radius * radius) return null;

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    return {
      nx: (dx / dist) * normalSign,
      ny: (dy / dist) * normalSign,
      depth: radius - dist,
      contactX: closestX,
      contactY: closestY,
    };
  }

  // Circle center is inside the rect — push out along nearest edge
  const leftPen = circle.x - rx;
  const rightPen = rx + rw - circle.x;
  const topPen = circle.y - ry;
  const bottomPen = ry + rh - circle.y;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

  let nx = 0;
  let ny = 0;
  if (minPen === leftPen) nx = 1;
  else if (minPen === rightPen) nx = -1;
  else if (minPen === topPen) ny = 1;
  else ny = -1;

  return {
    nx: nx * normalSign,
    ny: ny * normalSign,
    depth: radius + minPen,
    contactX: closestX,
    contactY: closestY,
  };
}

/**
 * Resolves a single dynamic sprite colliding against the 4 tank boundary walls.
 */
export function resolveTankBoundaryCollision(obj, tank = GAME_CONFIG.tank) {
  const { halfW, halfH } = getShape(obj);
  const rest = obj.restitution ?? 0.2;
  const left = tank.x;
  const right = tank.x + tank.width;
  const top = tank.y;
  const bottom = tank.y + tank.height;
  let collided = false;
  let impactSpeed = 0;
  let contactX = obj.x;
  let contactY = obj.y;

  if (obj.x - halfW < left) {
    obj.x = left + halfW;
    impactSpeed = Math.max(impactSpeed, Math.abs(obj.vx));
    obj.vx = Math.abs(obj.vx) * rest;
    contactX = left;
    contactY = obj.y;
    collided = true;
  } else if (obj.x + halfW > right) {
    obj.x = right - halfW;
    impactSpeed = Math.max(impactSpeed, Math.abs(obj.vx));
    obj.vx = -Math.abs(obj.vx) * rest;
    contactX = right;
    contactY = obj.y;
    collided = true;
  }

  if (obj.y - halfH < top) {
    obj.y = top + halfH;
    impactSpeed = Math.max(impactSpeed, Math.abs(obj.vy));
    obj.vy = Math.abs(obj.vy) * rest;
    contactX = obj.x;
    contactY = top;
    collided = true;
  } else if (obj.y + halfH >= bottom) {
    obj.y = bottom - halfH;
    impactSpeed = Math.max(impactSpeed, Math.abs(obj.vy));
    if (obj.vy > 75) {
      obj.vy = -obj.vy * rest;
    } else {
      obj.vy = 0;
    }
    obj.vx *= 0.85;
    obj.grounded = true;
    contactX = obj.x;
    contactY = bottom;
    collided = true;
  }

  return collided ? { contactX, contactY, impactSpeed, kind: "boundary" } : null;
}

/**
 * Resolves a single dynamic sprite colliding against a solid 4-sided fixed platform.
 */
export function resolvePlatformCollision(obj, platform) {
  const shape = getShape(obj);
  const rest = obj.restitution ?? 0.2;
  let contact = null;

  if (shape.kind === "circle") {
    // Normal points from circle -> platform
    contact = detectCircleVsRect(
      obj,
      shape.radius,
      platform.x,
      platform.y,
      platform.width,
      platform.height,
      1
    );
  } else {
    const platCenterX = platform.x + platform.width * 0.5;
    const platCenterY = platform.y + platform.height * 0.5;
    const dx = platCenterX - obj.x;
    const dy = platCenterY - obj.y;
    const overlapX = shape.halfW + platform.width * 0.5 - Math.abs(dx);
    if (overlapX <= 0) return null;
    const overlapY = shape.halfH + platform.height * 0.5 - Math.abs(dy);
    if (overlapY <= 0) return null;

    if (overlapX < overlapY) {
      const nx = dx >= 0 ? 1 : -1;
      contact = {
        nx,
        ny: 0,
        depth: overlapX,
        contactX: obj.x + nx * shape.halfW,
        contactY: obj.y,
      };
    } else {
      const ny = dy >= 0 ? 1 : -1;
      contact = {
        nx: 0,
        ny,
        depth: overlapY,
        contactX: obj.x,
        contactY: obj.y + ny * shape.halfH,
      };
    }
  }

  if (!contact) return null;

  // Separate object out of the static platform
  obj.x -= contact.nx * contact.depth;
  obj.y -= contact.ny * contact.depth;

  const velAlongNormal = obj.vx * contact.nx + obj.vy * contact.ny;
  let impactSpeed = 0;

  if (velAlongNormal > 0) {
    impactSpeed = velAlongNormal;
    if (contact.ny > 0.5 && velAlongNormal < 75) {
      // Resting smoothly on top of platform
      obj.vy = 0;
      obj.vx *= 0.86;
    } else {
      const bounce = -(1 + rest) * velAlongNormal;
      obj.vx += bounce * contact.nx;
      obj.vy += bounce * contact.ny;
    }
  }

  if (contact.ny > 0.5) {
    obj.grounded = true;
  }

  return {
    contactX: contact.contactX,
    contactY: contact.contactY,
    impactSpeed,
    kind: "platform",
  };
}

/**
 * Resolves positional separation and impulse velocity exchange between two sprites.
 */
export function resolveObjectPairCollision(a, b) {
  const invMassA = getInvMass(a);
  const invMassB = getInvMass(b);
  const invMassSum = invMassA + invMassB;
  if (invMassSum === 0) return null;

  const contact = detectObjectPairCollision(a, b);
  if (!contact) return null;

  // Mass-weighted positional separation (prevents sinking/overlap jitter)
  const sepPercent = 0.82;
  const corrMag = (Math.max(0, contact.depth - 0.05) / invMassSum) * sepPercent;
  const corrX = corrMag * contact.nx;
  const corrY = corrMag * contact.ny;

  a.x -= corrX * invMassA;
  a.y -= corrY * invMassA;
  b.x += corrX * invMassB;
  b.y += corrY * invMassB;

  // Relative velocity along contact normal
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const velAlongNormal = rvx * contact.nx + rvy * contact.ny;

  let impactSpeed = 0;
  if (velAlongNormal < 0) {
    impactSpeed = -velAlongNormal;
    const e = Math.min(a.restitution ?? 0.2, b.restitution ?? 0.2);
    const effectiveRest = impactSpeed < 65 ? 0 : e;
    const j = (-(1 + effectiveRest) * velAlongNormal) / invMassSum;

    const impX = j * contact.nx;
    const impY = j * contact.ny;
    a.vx -= impX * invMassA;
    a.vy -= impY * invMassA;
    b.vx += impX * invMassB;
    b.vy += impY * invMassB;

    // Light tangent friction so stacked crates move together smoothly
    const tx = -contact.ny;
    const ty = contact.nx;
    const vt = rvx * tx + rvy * ty;
    const friction = 0.16;
    const jt = Math.max(-j * friction, Math.min(j * friction, -vt / invMassSum));
    a.vx -= tx * jt * invMassA;
    a.vy -= ty * jt * invMassA;
    b.vx += tx * jt * invMassB;
    b.vy += ty * jt * invMassB;
  }

  // Mark upper object grounded when stacked vertically on another sprite
  if (contact.ny > 0.7) {
    a.grounded = true;
  } else if (contact.ny < -0.7) {
    b.grounded = true;
  }

  return {
    contactX: contact.contactX,
    contactY: contact.contactY,
    impactSpeed,
    kind: "object",
  };
}

/**
 * Runs a full collision pass for objects ↔ objects, objects ↔ platforms, and objects ↔ tank walls.
 */
export function resolveAllCollisions(
  objects,
  tank = GAME_CONFIG.tank,
  platforms = LEVEL_DATA.platforms,
  onImpact = null
) {
  if (!Array.isArray(objects) || objects.length === 0) return;

  const notify = (hit) => {
    if (hit && hit.impactSpeed > 70 && typeof onImpact === "function") {
      onImpact(hit);
    }
  };

  // 1. Pairwise sprite-to-sprite collisions
  for (let i = 0; i < objects.length; i++) {
    for (let j = i + 1; j < objects.length; j++) {
      notify(resolveObjectPairCollision(objects[i], objects[j]));
    }
  }

  // 2. Fixed platform collisions (all 4 sides)
  if (Array.isArray(platforms) && platforms.length > 0) {
    for (const obj of objects) {
      if (obj.isDragged) continue;
      for (const platform of platforms) {
        notify(resolvePlatformCollision(obj, platform));
      }
    }
  }

  // 3. Tank boundary walls (always enforced last so nothing ever escapes the tank)
  for (const obj of objects) {
    notify(resolveTankBoundaryCollision(obj, tank));
  }
}
