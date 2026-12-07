// The survey ship: thrust, drift, fuel burn, hull damage, docking.
import { clamp, dist } from './random.js';
import { WORLD_W, WORLD_H } from './world.js';

export function makeShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2, r: 14,
    fuel: 100, hull: 100, thrusting: false, invuln: 0,
  };
}

const THRUST = 260;
const TURN = 3.4;
const DRAG = 0.12;
const MAX_SPEED = 420;

export function updateShip(ship, input, dt, world, onEvent) {
  const prevFuel = ship.fuel;
  if (input.left) ship.angle -= TURN * dt;
  if (input.right) ship.angle += TURN * dt;

  ship.thrusting = false;
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * THRUST * dt;
    ship.vy += Math.sin(ship.angle) * THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - 6.5 * dt);
    ship.thrusting = true;
  }
  if (input.brake) {
    ship.vx *= Math.max(0, 1 - 2.2 * dt);
    ship.vy *= Math.max(0, 1 - 2.2 * dt);
  }

  // Gentle drag keeps drift readable without killing momentum.
  ship.vx *= Math.max(0, 1 - DRAG * dt);
  ship.vy *= Math.max(0, 1 - DRAG * dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The star pulls and burns.
  const sd = dist(ship.x, ship.y, world.star.x, world.star.y);
  const pull = 90000 / Math.max(220, sd * sd);
  ship.vx += ((world.star.x - ship.x) / sd) * pull * dt;
  ship.vy += ((world.star.y - ship.y) / sd) * pull * dt;
  if (sd < world.star.r + 40 && ship.invuln <= 0) {
    ship.hull = Math.max(0, ship.hull - 22 * dt);
    onEvent({ type: 'heat' });
  }

  // Soft world edge: the Reach pushes back.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 40) { ship.x = WORLD_W - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 40) { ship.y = WORLD_H - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Asteroid impacts.
  if (ship.invuln > 0) ship.invuln -= dt;
  for (const a of world.asteroids) {
    if (dist(ship.x, ship.y, a.x, a.y) < ship.r + a.r && ship.invuln <= 0) {
      ship.hull = Math.max(0, ship.hull - 12);
      ship.invuln = 1.2;
      // Bounce off the rock.
      const d = Math.max(1, dist(ship.x, ship.y, a.x, a.y));
      ship.vx = ((ship.x - a.x) / d) * 160;
      ship.vy = ((ship.y - a.y) / d) * 160;
      onEvent({ type: 'hit' });
      break;
    }
  }

  // Docking: slow near a station refuels.
  let docked = null;
  for (const s of world.stations) {
    if (dist(ship.x, ship.y, s.x, s.y) < s.r + 70 && Math.hypot(ship.vx, ship.vy) < 90) {
      docked = s;
      if (ship.fuel < 100) {
        ship.fuel = Math.min(100, ship.fuel + 26 * dt);
        if (Math.floor(ship.fuel) !== Math.floor(prevFuel) && Math.floor(ship.fuel) % 10 === 0) onEvent({ type: 'dock' });
      }
    }
  }
  return docked;
}

export function resetShip(ship, x, y) {
  ship.x = x; ship.y = y; ship.vx = 0; ship.vy = 0;
  ship.angle = -Math.PI / 2; ship.fuel = 100; ship.hull = 100; ship.invuln = 0;
}

export { clamp };
