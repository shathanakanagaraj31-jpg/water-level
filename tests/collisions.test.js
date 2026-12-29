import test from "node:test";
import assert from "node:assert/strict";
import { GAME_CONFIG } from "../js/config.js";
import { attachPhysicsProperties } from "../js/physics.js";
import {
  detectObjectPairCollision,
  resolveAllCollisions,
  resolveObjectPairCollision,
  resolvePlatformCollision,
  resolveTankBoundaryCollision,
} from "../js/collisions.js";

test("resolveTankBoundaryCollision keeps sprites inside all 4 tank walls", () => {
  const { tank } = GAME_CONFIG;
  const ball = attachPhysicsProperties({
    id: "b1",
    type: "ball",
    x: tank.x - 10,
    y: tank.y - 5,
    radius: 20,
    vx: -100,
    vy: -80,
  });

  resolveTankBoundaryCollision(ball, tank);
  assert.ok(ball.x - ball.radius >= tank.x);
  assert.ok(ball.y - ball.radius >= tank.y);
  assert.ok(ball.vx > 0, "bounces right off left wall");
  assert.ok(ball.vy > 0, "bounces down off top edge");

  ball.y = tank.y + tank.height + 15;
  ball.vy = 200;
  resolveTankBoundaryCollision(ball, tank);
  assert.equal(ball.grounded, true);
  assert.ok(ball.y + ball.radius <= tank.y + tank.height);
});

test("resolvePlatformCollision resolves top landing, underside bonk, and side push", () => {
  const plat = { id: "p", x: 300, y: 400, width: 200, height: 26 };

  // Landing on top
  const boxTop = attachPhysicsProperties({
    id: "bt",
    type: "wooden_box",
    x: 400,
    y: 382,
    width: 50,
    height: 50,
    vy: 140,
  });
  const topHit = resolvePlatformCollision(boxTop, plat);
  assert.ok(topHit);
  assert.equal(boxTop.y + 25, plat.y);
  assert.equal(boxTop.grounded, true);

  // Rising into underside
  const boxUnder = attachPhysicsProperties({
    id: "bu",
    type: "wooden_box",
    x: 400,
    y: 440,
    width: 50,
    height: 50,
    vy: -150,
  });
  const underHit = resolvePlatformCollision(boxUnder, plat);
  assert.ok(underHit);
  assert.equal(boxUnder.y - 25, plat.y + plat.height);
  assert.ok(boxUnder.vy >= 0, "stops rising through platform underside");

  // Side collision with a ball
  const ballSide = attachPhysicsProperties({
    id: "bs",
    type: "ball",
    x: 288,
    y: 413,
    radius: 20,
    vx: 120,
  });
  const sideHit = resolvePlatformCollision(ballSide, plat);
  assert.ok(sideHit);
  assert.ok(ballSide.x + ballSide.radius <= plat.x + 0.01);
  assert.ok(ballSide.vx < 0, "ball bounces left off platform side");
});

test("resolveObjectPairCollision separates and bounces circle-circle, circle-box, and box-box", () => {
  // Circle vs Circle
  const b1 = attachPhysicsProperties({ id: "b1", type: "ball", x: 300, y: 300, radius: 20, vx: 120 });
  const b2 = attachPhysicsProperties({ id: "b2", type: "ball", x: 330, y: 300, radius: 20, vx: -120 });
  assert.ok(detectObjectPairCollision(b1, b2));
  resolveObjectPairCollision(b1, b2);
  assert.ok(b2.x - b1.x >= 38);
  assert.ok(b1.vx < 0 && b2.vx > 0, "balls exchange rebound velocity");

  // Heavy stone pushes light wooden box more than stone moves
  const stone = attachPhysicsProperties({ id: "s1", type: "stone", x: 500, y: 300, width: 50, height: 50, vx: 100 });
  const box = attachPhysicsProperties({ id: "w1", type: "wooden_box", x: 540, y: 300, width: 50, height: 50, vx: 0 });
  const stoneStartX = stone.x;
  const boxStartX = box.x;
  resolveObjectPairCollision(stone, box);
  assert.ok(Math.abs(box.x - boxStartX) > Math.abs(stone.x - stoneStartX));

  // Circle vs Box
  const ball = attachPhysicsProperties({ id: "cb", type: "ball", x: 700, y: 268, radius: 20, vy: 150 });
  const raft = attachPhysicsProperties({ id: "cr", type: "floating_platform", x: 700, y: 300, width: 150, height: 30, vy: 0 });
  const hit = resolveObjectPairCollision(ball, raft);
  assert.ok(hit);
  assert.ok(ball.y < raft.y);
});

test("resolveAllCollisions invokes impact callback on strong collisions", () => {
  const impacts = [];
  const a = attachPhysicsProperties({ id: "a", type: "ball", x: 300, y: 300, radius: 20, vx: 220 });
  const b = attachPhysicsProperties({ id: "b", type: "ball", x: 325, y: 300, radius: 20, vx: -180 });
  resolveAllCollisions([a, b], GAME_CONFIG.tank, [], (hit) => impacts.push(hit));
  assert.ok(impacts.length >= 1);
  assert.ok(impacts[0].impactSpeed > 70);
});
