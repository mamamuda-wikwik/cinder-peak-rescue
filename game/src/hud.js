// Cockpit instruments drawn over the chase view: compass tape, airspeed
// and altitude tapes, artificial horizon, throttle/fuel/hull bars, the
// mission card and every title / briefing / debrief panel.

import { CENTRE_X, FLIGHT, PALETTE, VIEW_H, VIEW_W } from './config.js';
import { clamp } from './random.js';
import { altitudeFt, missionOf, PHASE, windNow } from './world.js';

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
}

function label(ctx, text, x, y, size = 13, colour = PALETTE.hudDim, align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `700 ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function value(ctx, text, x, y, size = 26, colour = PALETTE.hudInk, align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `700 ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, world) {
  if (world.phase === PHASE.title) return;
  drawCompassTape(ctx, world);
  drawMissionCard(ctx, world);
  drawScoreCard(ctx, world);
  drawInstrumentCluster(ctx, world);
  drawTapes(ctx, world);
  drawMessage(ctx, world);
}

function drawCompassTape(ctx, world) {
  const w = 460;
  const x = CENTRE_X - w / 2;
  panel(ctx, x, 14, w, 52);
  const heading = world.plane.headingDeg;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 6, 18, w - 12, 44, 10);
  ctx.clip();
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let deg = -90; deg <= 90; deg += 15) {
    const shown = ((Math.round(heading / 15) * 15 + deg) % 360 + 360) % 360;
    const offset = ((shown - heading + 540) % 360) - 180;
    const tx = CENTRE_X + offset * 2.4;
    ctx.strokeStyle = PALETTE.hudDim;
    ctx.lineWidth = shown % 45 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(tx, 52);
    ctx.lineTo(tx, shown % 45 === 0 ? 40 : 46);
    ctx.stroke();
    if (names[shown]) label(ctx, names[shown], tx, 36, 15, PALETTE.hudInk, 'center');
    else if (shown % 30 === 0) label(ctx, String(shown / 10).padStart(2, '0'), tx, 36, 12, PALETTE.hudDim, 'center');
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.lavaHot;
  ctx.beginPath();
  ctx.moveTo(CENTRE_X - 8, 66);
  ctx.lineTo(CENTRE_X + 8, 66);
  ctx.lineTo(CENTRE_X, 54);
  ctx.closePath();
  ctx.fill();
  value(ctx, `${String(Math.round(heading)).padStart(3, '0')}°`, CENTRE_X, 92, 20, PALETTE.hudInk, 'center');
  label(ctx, 'HDG', CENTRE_X + 44, 92, 12);
}

function drawMissionCard(ctx, world) {
  const mission = missionOf(world);
  const sortie = world.sortie;
  panel(ctx, 18, 14, 322, 118);
  label(ctx, `MISSION ${world.missionIndex + 1} — RESCUE`, 36, 40, 13, PALETTE.lavaHot);
  value(ctx, mission.name, 36, 66, 19);
  const pips = [];
  for (let i = 0; i < mission.rescue; i += 1) {
    if (i < sortie.delivered) pips.push('●');
    else if (i < sortie.delivered + sortie.aboard) pips.push('◐');
    else pips.push('○');
  }
  value(ctx, pips.join(' '), 36, 94, 20, PALETTE.ringBase);
  label(ctx, `${sortie.delivered} delivered · ${sortie.aboard} aboard · ${mission.rescue - sortie.delivered} to save`, 36, 118, 13);
  const minutes = Math.max(0, Math.floor(sortie.clockLeft / 60));
  const seconds = Math.max(0, Math.floor(sortie.clockLeft % 60));
  value(ctx, `${minutes}:${String(seconds).padStart(2, '0')}`, 322, 66, 24, sortie.clockLeft < 45 ? '#ff8a5c' : PALETTE.hudInk, 'right');
  label(ctx, 'DAYLIGHT', 322, 84, 11, PALETTE.hudDim, 'right');
}

function drawScoreCard(ctx, world) {
  panel(ctx, VIEW_W - 250, 14, 232, 118);
  label(ctx, 'SCORE', VIEW_W - 232, 40, 13, PALETTE.lavaHot);
  value(ctx, String(world.score).padStart(6, '0'), VIEW_W - 232, 72, 32);
  label(ctx, `combo x${world.combo} · best x${world.bestCombo}`, VIEW_W - 232, 96, 14);
  const wind = windNow(world);
  const arrow = wind > 0.12 ? '→' : wind < -0.12 ? '←' : '·';
  label(ctx, `wind ${arrow} ${Math.abs(Math.round(wind * 22))} kt · rings ${world.sortie.ringsFlown}`, VIEW_W - 232, 118, 14);
}

function bar(ctx, x, y, w, fraction, colour, warnAt = 0.22) {
  ctx.fillStyle = 'rgba(255, 233, 196, 0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 13, 6);
  ctx.fill();
  const filled = clamp(fraction, 0, 1);
  ctx.fillStyle = filled < warnAt ? '#ff5d47' : colour;
  if (filled > 0.01) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(13, w * filled), 13, 6);
    ctx.fill();
  }
}

function drawInstrumentCluster(ctx, world) {
  const plane = world.plane;
  const sortie = world.sortie;
  panel(ctx, 18, VIEW_H - 172, 430, 154);
  drawArtificialHorizon(ctx, world, 104, VIEW_H - 95, 62);
  label(ctx, 'THROTTLE', 196, VIEW_H - 140, 12, PALETTE.lavaHot);
  bar(ctx, 196, VIEW_H - 132, 220, plane.throttle, PALETTE.lavaHot, 0);
  label(ctx, 'FUEL', 196, VIEW_H - 102, 12, PALETTE.lavaHot);
  bar(ctx, 196, VIEW_H - 94, 220, sortie.fuel, PALETTE.river);
  label(ctx, 'HULL', 196, VIEW_H - 64, 12, PALETTE.lavaHot);
  bar(ctx, 196, VIEW_H - 56, 220, sortie.hull, PALETTE.ringBase);
  label(ctx, `${Math.round(plane.throttle * 100)}%`, 424, VIEW_H - 140, 13, PALETTE.hudInk, 'right');
  label(ctx, `${Math.round(sortie.fuel * 100)}%`, 424, VIEW_H - 102, 13, PALETTE.hudInk, 'right');
  label(ctx, `${Math.round(sortie.hull * 100)}%`, 424, VIEW_H - 64, 13, PALETTE.hudInk, 'right');
  // Cabin seats: who is riding home with you right now.
  label(ctx, 'CABIN', 196, VIEW_H - 24, 12, PALETTE.hudDim);
  for (let seat = 0; seat < FLIGHT.cabinSeats; seat += 1) {
    const sx = 262 + seat * 34;
    ctx.strokeStyle = PALETTE.hudEdge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sx, VIEW_H - 30, 12, 0, Math.PI * 2);
    ctx.stroke();
    if (seat < sortie.aboard) {
      ctx.fillStyle = PALETTE.lavaHot;
      ctx.beginPath();
      ctx.arc(sx, VIEW_H - 34, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(sx - 6, VIEW_H - 28, 12, 7);
    }
  }
}

function drawArtificialHorizon(ctx, world, cx, cy, radius) {
  const plane = world.plane;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.bank);
  const pitchShift = plane.pitch * radius * 1.15;
  ctx.fillStyle = '#7a3b5e';
  ctx.fillRect(-radius * 1.6, -radius * 1.6 + pitchShift, radius * 3.2, radius * 1.6);
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(-radius * 1.6, pitchShift, radius * 3.2, radius * 1.6);
  ctx.strokeStyle = PALETTE.hudInk;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-radius * 1.6, pitchShift);
  ctx.lineTo(radius * 1.6, pitchShift);
  ctx.stroke();
  ctx.lineWidth = 1.4;
  for (const step of [-30, -15, 15, 30]) {
    const y = pitchShift + step * 1.15;
    ctx.beginPath();
    ctx.moveTo(-24, y);
    ctx.lineTo(24, y);
    ctx.stroke();
  }
  ctx.restore();
  // Fixed aircraft symbol and bezel.
  ctx.strokeStyle = PALETTE.lavaHot;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 38, cy);
  ctx.lineTo(cx - 12, cy);
  ctx.lineTo(cx, cy + 8);
  ctx.lineTo(cx + 12, cy);
  ctx.lineTo(cx + 38, cy);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  label(ctx, 'ATTITUDE', cx, cy - radius - 8, 11, PALETTE.hudDim, 'center');
}

function drawTapes(ctx, world) {
  const plane = world.plane;
  // Airspeed tape, left of the plane; altitude tape on the right. Both
  // read at a glance in a thumbnail, which is the point of a tape.
  drawTape(ctx, 468, VIEW_H - 300, Math.round(plane.speedKt), 'SPD', 'KT', 20, plane.speedKt < FLIGHT.stallSpeedKt + 8);
  drawTape(ctx, VIEW_W - 560, VIEW_H - 300, altitudeFt(plane), 'ALT', 'FT', 500, plane.alt < 0.09);
  const vs = plane.verticalFpm;
  const vsText = `${vs >= 0 ? '+' : ''}${vs} FPM`;
  panel(ctx, VIEW_W - 250, VIEW_H - 172, 232, 154);
  label(ctx, 'VERTICAL SPEED', VIEW_W - 232, VIEW_H - 140, 12, PALETTE.lavaHot);
  value(ctx, vsText, VIEW_W - 232, VIEW_H - 108, 27, vs < -900 ? '#ff8a5c' : PALETTE.hudInk);
  label(ctx, 'DISTANCE FLOWN', VIEW_W - 232, VIEW_H - 76, 12, PALETTE.lavaHot);
  value(ctx, `${plane.distanceNm.toFixed(1)} NM`, VIEW_W - 232, VIEW_H - 46, 27);
  label(ctx, `bank ${Math.round(plane.bank * 57.3)}° · pitch ${Math.round(plane.pitch * 57.3)}°`, VIEW_W - 232, VIEW_H - 24, 13);
}

function drawTape(ctx, x, y, reading, name, unit, step, danger) {
  panel(ctx, x, y, 92, 196, 12);
  label(ctx, name, x + 46, y + 24, 13, PALETTE.lavaHot, 'center');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 32, 84, 118, 8);
  ctx.clip();
  const base = Math.round(reading / step) * step;
  for (let i = -3; i <= 3; i += 1) {
    const shown = base + i * step;
    const ty = y + 91 - i * 30 + ((reading - base) / step) * 30;
    ctx.strokeStyle = PALETTE.hudDim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 10, ty);
    ctx.lineTo(x + 24, ty);
    ctx.stroke();
    label(ctx, String(shown), x + 30, ty + 5, 14, PALETTE.hudDim);
  }
  ctx.restore();
  ctx.fillStyle = danger ? '#ff5d47' : PALETTE.lavaHot;
  ctx.beginPath();
  ctx.moveTo(x + 92, y + 82);
  ctx.lineTo(x + 92, y + 100);
  ctx.lineTo(x + 80, y + 91);
  ctx.closePath();
  ctx.fill();
  value(ctx, String(reading), x + 46, y + 178, 24, danger ? '#ff8a5c' : PALETTE.hudInk, 'center');
  label(ctx, unit, x + 46, y + 192, 11, PALETTE.hudDim, 'center');
}

function drawMessage(ctx, world) {
  if (world.warning && world.phase === PHASE.flying) {
    const blink = Math.sin(world.time * 6) > -0.25;
    if (blink) {
      panel(ctx, CENTRE_X - 300, 104, 600, 44, 12);
      value(ctx, world.warning, CENTRE_X, 134, 21, '#ffb59d', 'center');
    }
    return;
  }
  if (world.message && world.time < world.messageUntil) {
    panel(ctx, CENTRE_X - 320, 104, 640, 46, 12);
    value(ctx, world.message, CENTRE_X, 135, 22, PALETTE.hudInk, 'center');
  }
}

export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(16, 8, 20, 0.42)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  label(ctx, 'A VOLCANIC MOUNTAIN RESCUE FLIGHT GAME', CENTRE_X, 118, 17, PALETTE.lavaHot, 'center');
  value(ctx, 'CINDER PEAK', CENTRE_X, 196, 92, PALETTE.hudInk, 'center');
  value(ctx, 'RESCUE', CENTRE_X, 278, 92, PALETTE.lavaHot, 'center');
  label(ctx, 'Fly the ash fields. Skim the flares. Bring every climber home.', CENTRE_X, 324, 21, PALETTE.hudInk, 'center');
  panel(ctx, CENTRE_X - 330, 356, 660, 196);
  const lines = [
    ['STEER', 'Arrow keys / A D bank · W S pitch · or drag the mouse'],
    ['THROTTLE', 'Shift / E more · Ctrl / Q less · Space air-brake · wheel works too'],
    ['RESCUE', 'Skim low past a red flare to pick a climber up (3 seats)'],
    ['DELIVER', 'Thread the green BASE CAMP ring over the runway strip'],
    ['SURVIVE', 'Gold rings score · ash clouds wound · fuel and daylight run out'],
  ];
  lines.forEach(([head, body], i) => {
    label(ctx, head, CENTRE_X - 300, 392 + i * 32, 15, PALETTE.lavaHot);
    label(ctx, body, CENTRE_X - 176, 392 + i * 32, 16, PALETTE.hudInk);
  });
  const pulse = 0.72 + 0.28 * Math.sin(world.time * 3.4);
  ctx.globalAlpha = pulse;
  value(ctx, 'PRESS ENTER OR TAP TO FLY', CENTRE_X, 618, 30, PALETTE.ringBase, 'center');
  ctx.globalAlpha = 1;
  label(ctx, 'Altitude, speed and heading live on the tapes and compass — trust them in the smoke.', CENTRE_X, 656, 15, PALETTE.hudDim, 'center');
}

export function drawBriefing(ctx, world) {
  const mission = missionOf(world);
  ctx.fillStyle = 'rgba(16, 8, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, CENTRE_X - 360, 150, 720, 380);
  label(ctx, `MISSION ${world.missionIndex + 1} BRIEFING`, CENTRE_X, 206, 16, PALETTE.lavaHot, 'center');
  value(ctx, mission.name, CENTRE_X, 256, 40, PALETTE.hudInk, 'center');
  label(ctx, mission.brief, CENTRE_X, 300, 19, PALETTE.hudInk, 'center');
  const facts = [
    `Climbers to deliver: ${mission.rescue}`,
    `Daylight: ${mission.minutes} minutes · Cabin seats: ${FLIGHT.cabinSeats}`,
    `Wind off the cone: ${Math.round(mission.wind * 22)} kt gusts · Ash density: ${Math.round(mission.ash * 100)}%`,
    'Pick up low at the red flares, deliver through the green base ring.',
    'Gold rings are optional score. Ash clouds are not optional damage.',
  ];
  facts.forEach((line, i) => label(ctx, line, CENTRE_X, 348 + i * 34, 18, PALETTE.hudDim, 'center'));
  value(ctx, 'ENTER — TAKE OFF', CENTRE_X, 492, 27, PALETTE.ringBase, 'center');
}

export function drawDebrief(ctx, world) {
  const sortie = world.sortie;
  const won = world.phase === PHASE.landed || world.phase === PHASE.complete;
  ctx.fillStyle = won ? 'rgba(14, 26, 18, 0.55)' : 'rgba(30, 10, 14, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, CENTRE_X - 340, 132, 680, 420);
  const heading = world.phase === PHASE.complete
    ? 'THE MOUNTAIN IS EMPTY'
    : won
      ? 'MISSION COMPLETE'
      : sortie.fuel <= 0
        ? 'OUT OF FUEL OVER THE ASH'
        : sortie.clockLeft <= 0
          ? 'DARKNESS TOOK THE RIDGE'
          : 'DOWN IN THE ASH FIELD';
  label(ctx, won ? 'DEBRIEF — EVERYONE HOME' : 'DEBRIEF — SORTIE LOST', CENTRE_X, 188, 16, PALETTE.lavaHot, 'center');
  value(ctx, heading, CENTRE_X, 240, 42, won ? PALETTE.ringBase : '#ffb59d', 'center');
  const rows = [
    ['Climbers delivered', `${sortie.delivered} / ${missionOf(world).rescue}`],
    ['Gold rings threaded', String(sortie.ringsFlown)],
    ['Best combo', `x${world.bestCombo}`],
    ['Ash clouds struck', String(sortie.ashHits)],
    ['Distance flown', `${world.plane.distanceNm.toFixed(1)} NM`],
    ['Final score', String(world.score)],
  ];
  rows.forEach(([head, body], i) => {
    label(ctx, head, CENTRE_X - 280, 296 + i * 36, 18, PALETTE.hudDim);
    value(ctx, body, CENTRE_X + 280, 296 + i * 36, 21, PALETTE.hudInk, 'right');
  });
  const next = world.phase === PHASE.complete
    ? 'ENTER — FLY THE WHOLE SEASON AGAIN'
    : won
      ? 'ENTER — NEXT MISSION'
      : 'ENTER — REFUEL AND TRY AGAIN';
  value(ctx, next, CENTRE_X, 522, 26, PALETTE.ringBase, 'center');
}
