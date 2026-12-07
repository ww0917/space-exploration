// Canvas rendering: starfield, nebulae, the star, planets, stations, anomalies, asteroids,
// the ship with its thrust flame, scan rings and discovery flashes. Camera follows the ship.
import { WORLD_W, WORLD_H } from './world.js';

export function makeCamera() {
  return { x: 0, y: 0, zoom: 1, shake: 0 };
}

export function drawScene(ctx, vw, vh, world, ship, fx, time) {
  const cam = fx.camera;
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, vw, vh);

  const shakeX = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake : 0;
  const shakeY = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake : 0;
  ctx.save();
  ctx.translate(vw / 2 - cam.x * cam.zoom + shakeX, vh / 2 - cam.y * cam.zoom + shakeY);
  ctx.scale(cam.zoom, cam.zoom);

  // Nebulae.
  for (const n of world.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, `rgba(${n.hue},0.20)`);
    g.addColorStop(1, `rgba(${n.hue},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
  }

  // Background stars with a slow twinkle.
  for (const s of world.bgStars) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.7 + s.tw));
    ctx.fillStyle = s.warm ? `rgba(255,220,170,${a})` : `rgba(200,220,255,${a})`;
    ctx.fillRect(s.x - s.r / 2, s.y - s.r / 2, s.r, s.r);
  }

  // World edge.
  ctx.strokeStyle = 'rgba(120,170,255,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, WORLD_W - 40, WORLD_H - 40);

  drawStar(ctx, world.star, time);
  for (const s of world.stations) drawStation(ctx, s, time);
  for (const p of world.planets) drawPlanet(ctx, p, time);
  for (const a of world.anomalies) if (a.revealed) drawAnomaly(ctx, a, time);
  for (const a of world.asteroids) drawAsteroid(ctx, a, time);
  drawShip(ctx, ship, time);
  drawFx(ctx, fx, time);

  ctx.restore();
}

function drawStar(ctx, star, time) {
  const pulse = 1 + 0.04 * Math.sin(time * 1.6);
  const g = ctx.createRadialGradient(star.x, star.y, star.r * 0.2, star.x, star.y, star.r * 3.2);
  g.addColorStop(0, 'rgba(255,200,90,0.55)');
  g.addColorStop(0.35, 'rgba(255,150,60,0.16)');
  g.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(star.x, star.y, star.r * 3.2, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(star.x - 20, star.y - 20, 8, star.x, star.y, star.r * pulse);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.6, '#ffc95e');
  body.addColorStop(1, '#ff8a3c');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(star.x, star.y, star.r * pulse, 0, Math.PI * 2); ctx.fill();
  label(ctx, star.x, star.y - star.r - 16, 'SOLACE', '#ffd9a0');
}

function drawPlanet(ctx, p, time) {
  if (p.ring) {
    ctx.strokeStyle = 'rgba(220,190,255,0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r + 26, (p.r + 26) * 0.3, -0.4, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,190,255,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r + 38, (p.r + 38) * 0.3, -0.4, 0, Math.PI * 2); ctx.stroke();
  }
  const g = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r);
  g.addColorStop(0, p.color);
  g.addColorStop(1, p.land);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  // Surface markings.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 3; i++) {
    const a = p.spin + i * 2.1;
    ctx.beginPath();
    ctx.ellipse(p.x + Math.cos(a) * p.r * 0.4, p.y + Math.sin(a) * p.r * 0.35, p.r * 0.42, p.r * 0.16, a, 0, Math.PI * 2);
    ctx.fill();
  }
  // Atmosphere.
  ctx.strokeStyle = p.air;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 2, 0, Math.PI * 2); ctx.stroke();
  for (const m of p.moons) {
    const a = m.a + time * 0.12;
    ctx.fillStyle = '#cfd6e4';
    ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * m.d, p.y + Math.sin(a) * m.d, m.r, 0, Math.PI * 2); ctx.fill();
  }
  if (p.found) {
    ctx.strokeStyle = 'rgba(255,215,94,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 12, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  label(ctx, p.x, p.y - p.r - 14, p.found ? `${p.name} ✓` : p.name, p.found ? '#ffd75e' : '#dfe8ff');
}

function drawStation(ctx, s, time) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.sin(time * 0.5) * 0.08);
  ctx.strokeStyle = '#39c2ff';
  ctx.lineWidth = 3;
  ctx.strokeRect(-26, -10, 52, 20);
  ctx.fillStyle = '#0b2a44';
  ctx.fillRect(-26, -10, 52, 20);
  ctx.fillStyle = '#39c2ff';
  ctx.fillRect(-6, -22, 12, 12);
  ctx.fillRect(-34, -4, 8, 8);
  ctx.fillRect(26, -4, 8, 8);
  ctx.restore();
  const blink = 0.5 + 0.5 * Math.sin(time * 3);
  ctx.fillStyle = `rgba(255,120,120,${0.4 + blink * 0.6})`;
  ctx.beginPath(); ctx.arc(s.x, s.y - 22, 3, 0, Math.PI * 2); ctx.fill();
  label(ctx, s.x, s.y - 38, s.found ? `${s.name} ✓ FUEL` : `${s.name} · FUEL`, '#9fd0ff');
}

function drawAnomaly(ctx, a, time) {
  const pulse = 1 + 0.18 * Math.sin(time * 2.4 + a.pulse);
  ctx.strokeStyle = a.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(a.x, a.y, a.r * pulse + 10, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(time * 0.4 + a.pulse);
  ctx.fillStyle = a.color;
  if (a.rare) {
    ctx.fillRect(-4, -18, 8, 36);
    ctx.fillRect(-18, -4, 36, 8);
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(13, 12); ctx.lineTo(-13, 12); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  label(ctx, a.x, a.y - a.r - 16, a.found ? `${a.name} ✓` : `${a.name} ?`, a.color);
}

function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.fillStyle = a.shade;
  ctx.beginPath();
  ctx.moveTo(-a.r, -a.r * 0.4); ctx.lineTo(-a.r * 0.3, -a.r); ctx.lineTo(a.r, -a.r * 0.5);
  ctx.lineTo(a.r * 0.8, a.r * 0.6); ctx.lineTo(0, a.r); ctx.lineTo(-a.r * 0.8, a.r * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    const g = ctx.createLinearGradient(-12, 0, -12 - flick - 14, 0);
    g.addColorStop(0, 'rgba(255,220,120,0.95)');
    g.addColorStop(0.5, 'rgba(255,140,60,0.7)');
    g.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-12, -6); ctx.lineTo(-12 - flick - 14, 0); ctx.lineTo(-12, 6); ctx.closePath(); ctx.fill();
  }
  const blink = ship.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.fillStyle = blink ? 'rgba(220,235,255,0.35)' : '#dfe8ff';
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(-12, -11); ctx.lineTo(-6, 0); ctx.lineTo(-12, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#39c2ff';
  ctx.beginPath(); ctx.arc(4, 0, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFx(ctx, fx, time) {
  // Expanding scan rings.
  for (const ring of fx.rings) {
    const age = time - ring.t0;
    const p = Math.min(1, age / 1.1);
    if (p >= 1) continue;
    ctx.strokeStyle = `rgba(57,194,255,${0.8 * (1 - p)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(ring.x, ring.y, 30 + p * 700, 0, Math.PI * 2); ctx.stroke();
  }
  // Discovery flashes.
  for (const f of fx.flashes) {
    const age = time - f.t0;
    const p = Math.min(1, age / 0.9);
    if (p >= 1) continue;
    ctx.strokeStyle = `rgba(255,215,94,${0.9 * (1 - p)})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r + p * 60, 0, Math.PI * 2); ctx.stroke();
  }
  fx.rings = fx.rings.filter((r) => time - r.t0 < 1.1);
  fx.flashes = fx.flashes.filter((f) => time - f.t0 < 0.9);
}

function label(ctx, x, y, text, color) {
  ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  const w = ctx.measureText(text).width;
  ctx.fillRect(x - w / 2 - 5, y - 11, w + 10, 17);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 2);
}

export function drawMinimap(canvas, world, ship) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const sx = w / WORLD_W, sy = h / WORLD_H;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(4,8,20,0.9)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.arc(world.star.x * sx, world.star.y * sy, 6, 0, Math.PI * 2); ctx.fill();
  for (const p of world.planets) {
    ctx.fillStyle = p.found ? '#ffd75e' : p.color;
    ctx.beginPath(); ctx.arc(p.x * sx, p.y * sy, p.found ? 4 : 3, 0, Math.PI * 2); ctx.fill();
  }
  for (const a of world.anomalies) {
    if (!a.revealed) continue;
    ctx.fillStyle = a.color;
    ctx.beginPath(); ctx.arc(a.x * sx, a.y * sy, 3, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of world.stations) {
    ctx.fillStyle = '#39c2ff';
    ctx.fillRect(s.x * sx - 3, s.y * sy - 3, 6, 6);
  }
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ship.x * sx, ship.y * sy, 4.5, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
}
