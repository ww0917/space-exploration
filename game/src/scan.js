// Scanner and discovery log: pinging reveals hidden sites, flying close logs a find.
import { dist } from './random.js';

export function makeLog() {
  return { entries: [] };
}

export function addLog(log, clock, text, cls = '', gain = '') {
  log.entries.unshift({ time: clock, text, cls, gain });
  if (log.entries.length > 24) log.entries.length = 24;
}

export const SCAN_RANGE = 720;
export const DISCOVER_RANGE = 90;

export function scanPing(world, ship, log, clock, onEvent) {
  let revealed = 0;
  for (const a of world.anomalies) {
    if (!a.revealed && dist(ship.x, ship.y, a.x, a.y) < SCAN_RANGE) {
      a.revealed = true;
      revealed++;
      addLog(log, clock, `Scanner contact: ${a.name} — ${a.kind}`, 'rare');
    }
  }
  onEvent({ type: 'scan', revealed, x: ship.x, y: ship.y });
  return revealed;
}

export function checkDiscoveries(world, ship, state, log, clock, onEvent) {
  const trySite = (site) => {
    const reach = site.r + DISCOVER_RANGE;
    if (!site.found && dist(ship.x, ship.y, site.x, site.y) < reach) {
      site.found = true;
      state.credits += site.credits;
      state.ore += site.ore;
      state.discovered++;
      addLog(log, clock, `Discovered ${site.name} — ${site.kind}. ${site.blurb}.`, site.rare ? 'rare' : '', `+${site.credits} CR · +${site.ore} ORE`);
      onEvent({ type: 'discover', site, x: site.x, y: site.y });
      return true;
    }
    return false;
  };
  for (const p of world.planets) trySite(p);
  for (const a of world.anomalies) if (a.revealed) trySite(a);
  for (const s of world.stations) {
    if (!s.found && dist(ship.x, ship.y, s.x, s.y) < s.r + DISCOVER_RANGE) {
      s.found = true;
      addLog(log, clock, `Docked at ${s.name} — fuel station charted.`, '', '+25 CR');
      state.credits += 25;
      state.discovered++;
      onEvent({ type: 'discover', site: s, x: s.x, y: s.y });
    }
  }
}
