// The star map: one star, eight planets, three anomaly sites, two fuel stations and two
// asteroid fields, placed from a seed so the Reach is the same every expedition unless reseeded.
import { mulberry32, range, pick } from './random.js';

export const WORLD_W = 3600;
export const WORLD_H = 2400;

const PLANET_DEFS = [
  { name: 'Aurelia', kind: 'Verdant world', color: '#4fc98a', land: '#2f7d5c', air: 'rgba(120,220,170,0.35)', r: 52, credits: 90, ore: 12, blurb: 'breathable air, open water' },
  { name: 'Ferrum', kind: 'Iron world', color: '#c98a4f', land: '#7d4f2f', air: 'rgba(220,150,90,0.25)', r: 44, credits: 80, ore: 22, blurb: 'rich iron deposits' },
  { name: 'Glaciem', kind: 'Ice world', color: '#bfe6ff', land: '#7fb8d9', air: 'rgba(190,230,255,0.4)', r: 46, credits: 85, ore: 10, blurb: 'frozen seas, buried water ice' },
  { name: 'Theros', kind: 'Desert world', color: '#e0b25e', land: '#a8793a', air: 'rgba(230,190,100,0.22)', r: 48, credits: 75, ore: 14, blurb: 'dune seas and old riverbeds' },
  { name: 'Nadir', kind: 'Ringed gas giant', color: '#d9a0e0', land: '#8a5f9e', air: 'rgba(220,160,230,0.3)', r: 78, ring: true, credits: 130, ore: 30, blurb: 'storm bands and helium-3' },
  { name: 'Vesper', kind: 'Volcanic world', color: '#ff7a4d', land: '#8a2f1a', air: 'rgba(255,120,70,0.3)', r: 42, credits: 110, ore: 26, blurb: 'lava flows, rare minerals' },
  { name: 'Halcyon', kind: 'Ocean world', color: '#4fa8e0', land: '#2f6d9e', air: 'rgba(90,170,230,0.35)', r: 56, credits: 120, ore: 8, blurb: 'one endless ocean' },
  { name: 'Umbra', kind: 'Dark rock', color: '#9a94b8', land: '#5c5670', air: 'rgba(160,150,200,0.25)', r: 40, credits: 150, ore: 34, blurb: 'far out, dense metals' },
];

const ANOMALY_DEFS = [
  { name: 'SS Meridian', kind: 'Derelict station', color: '#ffd75e', r: 26, credits: 220, ore: 18, rare: false, blurb: 'a silent hulk, holds intact' },
  { name: 'Comet Ilya', kind: 'Comet', color: '#a8e8ff', r: 22, credits: 180, ore: 16, rare: false, blurb: 'ancient ice, older than the Reach' },
  { name: 'The Monolith', kind: 'Alien artifact', color: '#ff9fe8', r: 30, credits: 500, ore: 40, rare: true, blurb: 'not built by us — it hums' },
];

export function buildWorld(seed = 7) {
  const rng = mulberry32(seed);
  const star = { x: WORLD_W / 2, y: WORLD_H / 2, r: 95, name: 'Solace', color: '#ffb84d' };

  const spots = [
    [880, 640], [2560, 560], [700, 1780], [2900, 1700],
    [1500, 420], [2350, 2050], [420, 1150], [3200, 1150],
  ];
  const planets = PLANET_DEFS.map((d, i) => ({
    ...d, x: spots[i][0], y: spots[i][1],
    found: false, revealed: true,
    spin: range(rng, 0, Math.PI * 2),
    moons: d.ring ? [{ a: range(rng, 0, 6.28), d: d.r + 26, r: 7 }] : [],
  }));

  const anomalySpots = [[1750, 900], [3050, 620], [3300, 2150]];
  const anomalies = ANOMALY_DEFS.map((d, i) => ({
    ...d, x: anomalySpots[i][0], y: anomalySpots[i][1],
    found: false, revealed: false, pulse: range(rng, 0, 6.28),
  }));

  const stations = [
    { name: 'Port Meridian', x: 1080, y: 820, r: 30, color: '#39c2ff', found: false, revealed: true },
    { name: 'Outpost K-9', x: 2980, y: 1900, r: 30, color: '#39c2ff', found: false, revealed: true },
  ];

  const asteroids = [];
  const fields = [[1400, 1400, 260], [2700, 1200, 220]];
  for (const [cx, cy, rad] of fields) {
    for (let i = 0; i < 42; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * rad;
      asteroids.push({
        x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d,
        r: range(rng, 5, 15), rot: range(rng, 0, 6.28), vr: range(rng, -0.4, 0.4),
        vx: range(rng, -4, 4), vy: range(rng, -4, 4), shade: pick(rng, ['#8a8578', '#6f6a5e', '#a39d8d']),
      });
    }
  }

  // Background stars and nebulae, fixed by the same seed.
  const bgStars = [];
  for (let i = 0; i < 420; i++) {
    bgStars.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: range(rng, 0.6, 2.2), tw: range(rng, 0, 6.28), warm: rng() < 0.25 });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: range(rng, 260, 520), hue: pick(rng, ['90,60,160', '30,90,160', '160,60,110', '20,120,120']) });
  }

  return { seed, star, planets, anomalies, stations, asteroids, bgStars, nebulae };
}
