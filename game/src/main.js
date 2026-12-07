// Starlight Reach: bootstrap, game loop, HUD, title and mission-end screens.
import { buildWorld } from './world.js';
import { makeShip, updateShip, resetShip } from './ship.js';
import { makeLog, addLog, scanPing, checkDiscoveries } from './scan.js';
import { fmtTime } from './random.js';
import { makeInput, bindInput, consumeQueued } from './input.js';
import { makeCamera, drawScene, drawMinimap } from './render.js';
import { shotFromUrl, applyShot } from './shots.js';
import {
  ensureAudio, setMuted, isMuted, startHum, stopHum,
  playScan, playDiscovery, playPickup, playAlarm, playDock,
} from './audio.js';

const MISSION_SECONDS = 300;
const START_X = 1000, START_Y = 900;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const hud = document.getElementById('hud');
const titleEl = document.getElementById('title');
const overEl = document.getElementById('gameover');
const logEl = document.getElementById('log');
const toastEl = document.getElementById('toast');
const objEl = document.getElementById('objtext');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const world = buildWorld(7);
const ship = makeShip(START_X, START_Y);
const log = makeLog();
const input = makeInput();

const game = {
  world, ship, log, state: 'title', time: 0,
  camera: makeCamera(),
  fx: { rings: [], flashes: [], camera: null },
  objective: 'Survey the Reach — scan planets and anomalies, then bring the finds home.',
  ended: false,
};
game.fx.camera = game.camera;

const state = { credits: 0, ore: 0, discovered: 0, timeLeft: MISSION_SECONDS };
game.score = state;

bindInput(input, canvas, () => ensureAudio());

let toastTimer = null;
function toast(text, ms = 2200) {
  toastEl.textContent = text;
  toastEl.style.opacity = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.style.opacity = '0'; }, ms);
}

function showTitle() {
  game.state = 'title';
  titleEl.classList.remove('hidden');
  overEl.classList.add('hidden');
  hud.classList.add('hidden');
  stopHum();
}

function startMission() {
  titleEl.classList.add('hidden');
  overEl.classList.add('hidden');
  hud.classList.remove('hidden');
  resetShip(ship, START_X, START_Y);
  state.credits = 0; state.ore = 0; state.discovered = 0; state.timeLeft = MISSION_SECONDS;
  log.entries.length = 0;
  for (const p of world.planets) p.found = false;
  for (const a of world.anomalies) { a.found = false; a.revealed = false; }
  for (const s of world.stations) s.found = false;
  game.fx.rings.length = 0;
  game.fx.flashes.length = 0;
  game.camera.x = ship.x; game.camera.y = ship.y; game.camera.zoom = 1;
  game.objective = 'Survey the Reach — scan planets and anomalies, then bring the finds home.';
  addLog(log, fmtTime(state.timeLeft), 'Mission clock started — 5:00 to chart the Reach.');
  game.state = 'playing';
  game.ended = false;
  ensureAudio();
}

function endMission(reason) {
  if (game.ended) return;
  game.ended = true;
  game.state = 'over';
  stopHum();
  const found = state.discovered;
  const total = world.planets.length + world.anomalies.length + world.stations.length;
  document.getElementById('endtitle').textContent = reason === 'destroyed' ? 'SHIP LOST' : 'MISSION COMPLETE';
  document.getElementById('endsummary').textContent = reason === 'destroyed'
    ? 'The Kestrel is gone. The Reach keeps its secrets — for now.'
    : 'The mission clock ran out. The Kestrel returns with its charts.';
  document.getElementById('endstats').innerHTML =
    `<div><b>CREDITS</b> ${state.credits}</div>` +
    `<div><b>ORE</b> ${state.ore} units</div>` +
    `<div><b>SITES CHARTED</b> ${found} of ${total}</div>` +
    `<div><b>FUEL LEFT</b> ${Math.floor(ship.fuel)} · <b>HULL</b> ${Math.floor(ship.hull)}</div>`;
  overEl.classList.remove('hidden');
  hud.classList.add('hidden');
}

function handleEvent(ev) {
  if (ev.type === 'scan') {
    playScan();
    game.fx.rings.push({ x: ev.x, y: ev.y, t0: game.time });
    if (ev.revealed === 0) toast('Scanner: nothing new in range');
  } else if (ev.type === 'discover') {
    playDiscovery(ev.site.rare);
    game.fx.flashes.push({ x: ev.x, y: ev.y, r: ev.site.r, t0: game.time });
    toast(ev.site.rare ? `★ ${ev.site.name} — +${ev.site.credits} CR` : `${ev.site.name} charted — +${ev.site.credits} CR`);
    game.camera.shake = 5;
  } else if (ev.type === 'hit') {
    playAlarm();
    game.camera.shake = 9;
    toast('Hull hit — asteroid impact!');
  } else if (ev.type === 'heat') {
    if (Math.floor(game.time * 2) % 2 === 0) playAlarm();
    toast('Warning — too close to Solace!');
  } else if (ev.type === 'dock') {
    playDock();
  }
}

function updateHud() {
  document.getElementById('credits').textContent = state.credits;
  document.getElementById('ore').textContent = state.ore;
  document.getElementById('fuel').textContent = Math.floor(ship.fuel);
  document.getElementById('fuelbar').style.width = `${ship.fuel}%`;
  document.getElementById('hull').textContent = Math.floor(ship.hull);
  document.getElementById('hullbar').style.width = `${ship.hull}%`;
  document.getElementById('clock').textContent = fmtTime(state.timeLeft);
  document.getElementById('mutebtn').textContent = isMuted() ? 'SOUND OFF' : 'SOUND ON';
  objEl.textContent = game.objective;
  const items = log.entries.slice(0, 6);
  logEl.innerHTML = items.map((e) =>
    `<li class="${e.cls}"><span class="time">${e.time}</span>${e.text}${e.gain ? ` <span class="gain">${e.gain}</span>` : ''}</li>`).join('');
  drawMinimap(minimap, world, ship);
}

let last = performance.now();
let lowFuelWarned = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  if (game.camera.shake > 0) game.camera.shake = Math.max(0, game.camera.shake - 30 * dt);

  const q = consumeQueued(input);

  if (q.mute) setMuted(!isMuted());
  if (game.state === 'title' && (q.start || input.mouse.clicked)) {
    input.mouse.clicked = false;
    startMission();
  } else if (game.state === 'over' && q.restart) {
    startMission();
  }

  if (game.state === 'playing') {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      endMission('time');
    }
    if (ship.fuel < 20 && !lowFuelWarned) {
      lowFuelWarned = true;
      toast('Fuel low — find a station!');
      playAlarm();
    }
    if (ship.fuel > 30) lowFuelWarned = false;

    const docked = updateShip(ship, input, dt, world, handleEvent);
    if (docked) game.objective = `Docked at ${docked.name} — refuelling…`;
    if (q.scan) scanPing(world, ship, log, fmtTime(state.timeLeft), handleEvent);
    checkDiscoveries(world, ship, state, log, fmtTime(state.timeLeft), handleEvent);

    if (ship.thrusting) startHum(); else stopHum();
    if (ship.hull <= 0) endMission('destroyed');

    // Camera eases to the ship.
    const cam = game.camera;
    cam.x += (ship.x - cam.x) * Math.min(1, 5 * dt);
    cam.y += (ship.y - cam.y) * Math.min(1, 5 * dt);
    updateHud();
  } else if (game.state === 'title') {
    // Slow drift behind the title so it reads as a living map.
    game.camera.x = world.star.x + Math.cos(game.time * 0.05) * 500;
    game.camera.y = world.star.y + Math.sin(game.time * 0.05) * 320;
    game.camera.zoom = 0.55;
  }

  drawScene(ctx, window.innerWidth, window.innerHeight, world, ship, game.fx, game.time);
  requestAnimationFrame(frame);
}

// Buttons.
document.getElementById('scanbtn').addEventListener('click', () => { input.scanQueued = true; });
document.getElementById('mutebtn').addEventListener('click', () => { input.muteQueued = true; });
titleEl.addEventListener('click', () => { input.startQueued = true; });
overEl.addEventListener('click', () => { input.restartQueued = true; });

// Screenshot setups run before the first frame.
const shot = shotFromUrl();
if (shot) {
  showTitle();
  startMission();
  applyShot(game, shot);
  updateHud();
} else {
  showTitle();
  game.camera.x = world.star.x;
  game.camera.y = world.star.y;
  game.camera.zoom = 0.55;
}
requestAnimationFrame(frame);
