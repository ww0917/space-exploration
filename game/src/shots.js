// Deterministic screenshot setups: ?shot=cover|play|scan|far puts the game in a readable,
// mid-action state before the first frame, so real browser renders can be captured directly.
import { addLog } from './scan.js';
import { resetShip } from './ship.js';

export function shotFromUrl() {
  const q = new URLSearchParams(window.location.search);
  return q.get('shot') || null;
}

export function applyShot(game, name) {
  const { world, ship, score, log, fx } = game;
  game.state = 'playing';
  const t = game.time;

  const seedLog = (entries) => {
    for (const e of entries) addLog(log, e.time, e.text, e.cls, e.gain);
  };

  if (name === 'cover') {
    // Ship beside Aurelia, three finds already logged, scan ring answering.
    resetShip(ship, 1010, 760);
    ship.angle = -0.5;
    ship.vx = 26; ship.vy = -10;
    ship.fuel = 72; ship.hull = 96;
    score.credits = 340; score.ore = 48; score.discovered = 3; score.timeLeft = 221;
    world.planets[0].found = true;
    world.planets[1].found = true;
    world.anomalies[0].revealed = true; world.anomalies[0].found = true;
    seedLog([
      { time: '4:52', text: 'Discovered Aurelia — Verdant world. breathable air, open water.', cls: '', gain: '+90 CR · +12 ORE' },
      { time: '4:31', text: 'Discovered Ferrum — Iron world. rich iron deposits.', cls: '', gain: '+80 CR · +22 ORE' },
      { time: '4:12', text: 'Scanner contact: SS Meridian — Derelict station', cls: 'rare', gain: '' },
      { time: '4:03', text: 'Discovered SS Meridian — Derelict station. a silent hulk, holds intact.', cls: 'rare', gain: '+220 CR · +18 ORE' },
    ]);
    fx.rings.push({ x: ship.x, y: ship.y, t0: t - 0.45 });
    game.camera.x = ship.x; game.camera.y = ship.y; game.camera.zoom = 1;
    game.objective = 'Next: scan the ice world Glaciem — then push out to the ringed giant Nadir.';
  } else if (name === 'play') {
    // Mid-thrust between the star and Vesper, inside an asteroid field.
    resetShip(ship, 1620, 1330);
    ship.angle = 0.6;
    ship.vx = 150; ship.vy = 90;
    ship.thrusting = true;
    ship.fuel = 58; ship.hull = 88;
    score.credits = 215; score.ore = 36; score.discovered = 2; score.timeLeft = 168;
    world.planets[0].found = true;
    world.planets[5].revealed = true;
    seedLog([
      { time: '4:52', text: 'Discovered Aurelia — Verdant world. breathable air, open water.', cls: '', gain: '+90 CR · +12 ORE' },
      { time: '4:20', text: 'Discovered Glaciem — Ice world. frozen seas, buried water ice.', cls: '', gain: '+85 CR · +10 ORE' },
      { time: '3:58', text: 'Scanner contact: Comet Ilya — Comet', cls: 'rare', gain: '' },
    ]);
    game.camera.x = ship.x; game.camera.y = ship.y; game.camera.zoom = 1;
    game.objective = 'Asteroid field ahead — brake or thread through. Vesper is close.';
  } else if (name === 'scan') {
    // Beside the Monolith, the rare artifact, scan ring wide open.
    resetShip(ship, 3180, 2060);
    ship.angle = 2.4;
    ship.fuel = 41; ship.hull = 100;
    score.credits = 610; score.ore = 74; score.discovered = 5; score.timeLeft = 96;
    for (const p of world.planets.slice(0, 4)) p.found = true;
    world.anomalies[2].revealed = true; world.anomalies[2].found = true;
    seedLog([
      { time: '3:12', text: 'Discovered Nadir — Ringed gas giant. storm bands and helium-3.', cls: '', gain: '+130 CR · +30 ORE' },
      { time: '2:48', text: 'Scanner contact: The Monolith — Alien artifact', cls: 'rare', gain: '' },
      { time: '2:41', text: 'Discovered The Monolith — Alien artifact. not built by us — it hums.', cls: 'rare', gain: '+500 CR · +40 ORE' },
    ]);
    fx.rings.push({ x: ship.x, y: ship.y, t0: t - 0.6 });
    fx.flashes.push({ x: world.anomalies[2].x, y: world.anomalies[2].y, r: 30, t0: t - 0.25 });
    game.camera.x = ship.x; game.camera.y = ship.y; game.camera.zoom = 1;
    game.objective = 'The Monolith is charted. Fuel is low — Outpost K-9 is nearby.';
  } else if (name === 'far') {
    // Wide view: the far edge of the Reach, Umbra and the artifact in frame.
    resetShip(ship, 3250, 2130);
    ship.angle = -2.2;
    ship.fuel = 33; ship.hull = 92;
    score.credits = 705; score.ore = 88; score.discovered = 6; score.timeLeft = 74;
    for (const p of world.planets.slice(0, 6)) p.found = true;
    world.anomalies[2].revealed = true; world.anomalies[2].found = true;
    world.anomalies[1].revealed = true;
    seedLog([
      { time: '2:41', text: 'Discovered The Monolith — Alien artifact. not built by us — it hums.', cls: 'rare', gain: '+500 CR · +40 ORE' },
      { time: '2:05', text: 'Discovered Umbra — Dark rock. far out, dense metals.', cls: '', gain: '+150 CR · +34 ORE' },
      { time: '1:34', text: 'Scanner contact: Comet Ilya — Comet', cls: 'rare', gain: '' },
    ]);
    game.camera.x = 3050; game.camera.y = 1980; game.camera.zoom = 0.62;
    game.objective = 'Deep space pays best. One more find, then burn home to refuel.';
  }
  game.state = 'playing';
}
