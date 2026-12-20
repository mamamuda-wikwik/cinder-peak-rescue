// Cinder Peak Rescue — entry point. Wires input, simulation, rendering,
// instruments and sound into one requestAnimationFrame loop, and handles
// the title → briefing → flying → debrief flow.

import { createAudio } from './audio.js';
import { drawBriefing, drawDebrief, drawHud, drawTitle } from './hud.js';
import { createInput } from './input.js';
import { drawScene } from './render.js';
import { applyShot } from './shots.js';
import { createWorld, PHASE, startMission, updateWorld } from './world.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed')) || (shotName ? 20261220 : (Date.now() % 1000000007));

const world = createWorld(seed);
const audio = createAudio();
const input = createInput(canvas, () => audio.start());

let shotFrozen = false;
if (shotName && applyShot(world, shotName)) {
  shotFrozen = true;
}

function advanceFlow() {
  const go = input.wasPressed('enter', ' ');
  if (world.phase === PHASE.title && go) {
    world.phase = PHASE.briefing;
  } else if (world.phase === PHASE.briefing && go) {
    startMission(world, world.missionIndex);
  } else if (world.phase === PHASE.landed && go) {
    world.missionIndex += 1;
    world.phase = PHASE.briefing;
  } else if (world.phase === PHASE.complete && go) {
    world.score = 0;
    world.bestCombo = 0;
    world.missionIndex = 0;
    world.phase = PHASE.briefing;
  } else if (world.phase === PHASE.crashed && go) {
    world.phase = PHASE.briefing;
  }
  if (input.wasPressed('r') && world.phase === PHASE.flying) {
    world.phase = PHASE.briefing;
  }
  if (input.wasPressed('m')) {
    // A quiet cockpit: toggling twice restarts the synth at zero gain.
    audio.update(0, 0, false);
  }
}

// Taps and clicks also advance menus, for touch pilots.
canvas.addEventListener('pointerdown', () => {
  if (shotFrozen) return;
  if (world.phase === PHASE.title) world.phase = PHASE.briefing;
  else if (world.phase === PHASE.briefing) startMission(world, world.missionIndex);
  else if (world.phase === PHASE.landed) {
    world.missionIndex += 1;
    world.phase = PHASE.briefing;
  } else if (world.phase === PHASE.complete) {
    world.score = 0;
    world.missionIndex = 0;
    world.phase = PHASE.briefing;
  } else if (world.phase === PHASE.crashed) world.phase = PHASE.briefing;
});

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, Math.max(0.001, (stamp - lastStamp) / 1000));
  lastStamp = stamp;
  if (!shotFrozen) {
    advanceFlow();
    const controls = input.poll(dt);
    const events = updateWorld(world, controls, input.consumeThrottle(), dt);
    for (const event of events) audio.event(event);
    audio.update(world.plane.throttle, world.plane.speedKt, world.phase === PHASE.flying);
    input.endFrame();
  }
  drawScene(ctx, world);
  drawHud(ctx, world);
  if (world.phase === PHASE.title) drawTitle(ctx, world);
  else if (world.phase === PHASE.briefing) drawBriefing(ctx, world);
  else if (world.phase === PHASE.landed || world.phase === PHASE.crashed || world.phase === PHASE.complete) {
    drawDebrief(ctx, world);
  }
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);
