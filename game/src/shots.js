// Deterministic screenshot scenes. A ?shot=<name> query poses the world
// in a real mid-flight moment — same renderer, same HUD, fixed seed — so
// the maker can capture honest renders of the game with a headless browser.

import { PHASE, say } from './world.js';

function pose(world, setup) {
  world.phase = PHASE.flying;
  world.time = 37.4;
  world.plane.distanceNm = 18.6;
  world.plane.headingDeg = 47;
  world.plane.throttle = 0.74;
  world.plane.speedKt = 156;
  world.score = 2840;
  world.combo = 4;
  world.bestCombo = 6;
  world.sortie.fuel = 0.68;
  world.sortie.hull = 0.86;
  world.sortie.clockLeft = 212;
  world.sortie.ringsFlown = 5;
  setup(world);
}

export const SHOT_NAMES = ['cover', 'rescue', 'runway', 'complete'];

export function applyShot(world, name) {
  if (name === 'cover') {
    pose(world, (w) => {
      w.plane.x = -0.08;
      w.plane.alt = 0.56;
      w.plane.bank = 0.24;
      w.plane.pitch = 0.08;
      w.plane.verticalFpm = 640;
      w.sortie.delivered = 1;
      w.sortie.aboard = 1;
      w.entities.push(
        { kind: 'ring', x: 0.06, alt: 0.6, z: 0.16, seed: 11, judged: false, wobble: 1 },
        { kind: 'hiker', x: -0.52, alt: 0.08, z: 0.55, seed: 23, judged: false, wobble: 2 },
        { kind: 'ash', x: 0.62, alt: 0.72, z: 0.62, seed: 37, judged: false, wobble: 3 },
        { kind: 'ring', x: -0.3, alt: 0.7, z: 0.78, seed: 41, judged: false, wobble: 4 },
      );
      say(w, 'Ring clean  +180 — climber flare to port', 99);
    });
  } else if (name === 'rescue') {
    pose(world, (w) => {
      w.plane.x = 0.18;
      w.plane.alt = 0.17;
      w.plane.bank = -0.31;
      w.plane.pitch = -0.05;
      w.plane.throttle = 0.46;
      w.plane.speedKt = 104;
      w.plane.headingDeg = 128;
      w.plane.verticalFpm = -420;
      w.sortie.delivered = 0;
      w.sortie.aboard = 2;
      w.sortie.fuel = 0.44;
      w.entities.push(
        { kind: 'hiker', x: 0.58, alt: 0.07, z: 0.2, seed: 53, judged: false, wobble: 1 },
        { kind: 'ash', x: -0.55, alt: 0.5, z: 0.5, seed: 59, judged: false, wobble: 2 },
        { kind: 'fuel', x: -0.1, alt: 0.62, z: 0.72, seed: 61, judged: false, wobble: 3 },
      );
      say(w, 'Skim the flare — one seat left in the cabin', 99);
    });
  } else if (name === 'runway') {
    pose(world, (w) => {
      w.plane.x = 0.04;
      w.plane.alt = 0.3;
      w.plane.bank = 0.06;
      w.plane.pitch = -0.1;
      w.plane.throttle = 0.38;
      w.plane.speedKt = 96;
      w.plane.headingDeg = 271;
      w.plane.verticalFpm = -780;
      w.sortie.delivered = 2;
      w.sortie.aboard = 1;
      w.sortie.fuel = 0.31;
      w.entities.push(
        { kind: 'base', x: 0.14, alt: 0.24, z: 0.18, seed: 71, judged: false, wobble: 1 },
        { kind: 'ring', x: -0.58, alt: 0.66, z: 0.66, seed: 73, judged: false, wobble: 2 },
      );
      say(w, 'Final approach — deliver through the base ring', 99);
    });
  } else if (name === 'complete') {
    pose(world, (w) => {
      w.plane.x = 0;
      w.plane.alt = 0.48;
      w.plane.bank = 0.12;
      w.sortie.delivered = 3;
      w.sortie.aboard = 0;
      w.sortie.ashHits = 1;
      w.score = 6120;
      w.phase = PHASE.landed;
      w.entities.push(
        { kind: 'base', x: 0.1, alt: 0.3, z: 0.55, seed: 83, judged: false, wobble: 1 },
      );
    });
  } else {
    return false;
  }
  return true;
}
