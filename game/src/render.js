// Scene rendering: dusk sky, the smoking cone, layered ridges, the ash
// valley floor, approaching rings and flares, and the rescue plane itself
// in chase view. Everything is drawn with canvas paths — no image files.

import { CENTRE_X, HORIZON_Y, PALETTE, VIEW_H, VIEW_W } from './config.js';
import { clamp, lerp, ridgeHeight } from './random.js';
import { terrainAt, windNow } from './world.js';

export function planeScreenPos(world) {
  const plane = world.plane;
  const bob = Math.sin(world.time * 2.1) * 3;
  return {
    x: CENTRE_X + plane.x * 372,
    y: 512 - plane.alt * 288 + bob,
  };
}

// Project an approaching entity: z=1 is a speck on the horizon, z=0 is at
// the plane. Lateral offset is measured against the plane's own position.
export function projectEntity(world, entity) {
  const t = clamp(1 - entity.z, 0, 1);
  const scale = 0.06 + Math.pow(t, 2.1) * 1.5;
  const horizonX = CENTRE_X + (entity.x - world.plane.x * 0.25) * 210;
  const nearX = CENTRE_X + entity.x * 372;
  const horizonY = HORIZON_Y + 26 - entity.alt * 120;
  const nearY = 512 - entity.alt * 288;
  return {
    x: lerp(horizonX, nearX, Math.pow(t, 1.6)),
    y: lerp(horizonY, nearY, Math.pow(t, 1.6)),
    scale,
    t,
  };
}

export function drawScene(ctx, world) {
  const shakeX = world.shake > 0 ? Math.sin(world.time * 71) * world.shake * 7 : 0;
  const shakeY = world.shake > 0 ? Math.cos(world.time * 83) * world.shake * 5 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawSky(ctx, world);
  drawVolcano(ctx, world);
  drawRidgeLayer(ctx, world, 11, 0.16, 118, PALETTE.farPeak, 0.9);
  drawRidgeLayer(ctx, world, 29, 0.34, 158, PALETTE.midPeak, 1);
  drawValleyFloor(ctx, world);
  drawEntities(ctx, world);
  drawParticles(ctx, world);
  drawPlane(ctx, world);
  ctx.restore();
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 92, 60, ${world.flash * 0.28})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  drawVignette(ctx);
}

function drawSky(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 90);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.52, PALETTE.skyMid);
  grad.addColorStop(0.86, PALETTE.skyLow);
  grad.addColorStop(1, '#f2a65a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Early stars in the upper sky.
  ctx.fillStyle = 'rgba(255, 240, 214, 0.8)';
  for (let i = 0; i < 90; i += 1) {
    const sx = (i * 173.3 + 41) % VIEW_W;
    const sy = (i * 97.7) % 190;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(world.time * 0.8 + i));
    ctx.globalAlpha = twinkle * (1 - sy / 220);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Low sun, left of the cone.
  const sunX = 318 - world.plane.x * 26;
  const sunY = 268;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 217, 160, 0.95)');
  glow.addColorStop(0.25, 'rgba(255, 170, 92, 0.55)');
  glow.addColorStop(1, 'rgba(255, 140, 70, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  drawCloudBand(ctx, world, 92, 0.5, 'rgba(70, 34, 74, 0.55)');
  drawCloudBand(ctx, world, 168, 0.85, 'rgba(112, 48, 74, 0.5)');
}

function drawCloudBand(ctx, world, baseY, speed, colour) {
  ctx.fillStyle = colour;
  const drift = (world.time * 6 * speed + world.plane.distanceNm * 90 * speed) % 420;
  for (let i = -1; i < 5; i += 1) {
    const cx = i * 420 - drift + ((i * 131) % 90);
    const cy = baseY + ((i * 47) % 36);
    for (const [ox, oy, r] of [[0, 0, 62], [58, 8, 46], [-58, 10, 42], [112, 16, 32]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox, cy + oy, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawVolcano(ctx, world) {
  const peakX = 872 - world.plane.x * 44;
  const peakY = 148;
  const baseY = HORIZON_Y + 66;
  const halfBase = 330;
  // Cone body with a lit western face and a shadowed eastern face.
  ctx.fillStyle = '#4c2a44';
  ctx.beginPath();
  ctx.moveTo(peakX - halfBase, baseY);
  ctx.lineTo(peakX - 44, peakY + 16);
  ctx.lineTo(peakX + 52, peakY + 10);
  ctx.lineTo(peakX + halfBase, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 150, 84, 0.28)';
  ctx.beginPath();
  ctx.moveTo(peakX - halfBase, baseY);
  ctx.lineTo(peakX - 44, peakY + 16);
  ctx.lineTo(peakX - 6, peakY + 26);
  ctx.lineTo(peakX - 120, baseY);
  ctx.closePath();
  ctx.fill();
  // Snow and ash cap.
  ctx.fillStyle = PALETTE.snow;
  ctx.beginPath();
  ctx.moveTo(peakX - 92, peakY + 62);
  ctx.lineTo(peakX - 44, peakY + 16);
  ctx.lineTo(peakX + 52, peakY + 10);
  ctx.lineTo(peakX + 104, peakY + 58);
  ctx.lineTo(peakX + 40, peakY + 46);
  ctx.lineTo(peakX - 8, peakY + 66);
  ctx.lineTo(peakX - 48, peakY + 44);
  ctx.closePath();
  ctx.fill();
  // Crater glow and lava tongues.
  const crater = ctx.createRadialGradient(peakX + 4, peakY + 18, 2, peakX + 4, peakY + 18, 66);
  crater.addColorStop(0, 'rgba(255, 196, 107, 0.95)');
  crater.addColorStop(0.4, 'rgba(255, 122, 47, 0.75)');
  crater.addColorStop(1, 'rgba(255, 90, 40, 0)');
  ctx.fillStyle = crater;
  ctx.beginPath();
  ctx.ellipse(peakX + 4, peakY + 20, 66, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.lava;
  ctx.lineCap = 'round';
  for (const [offset, length, width] of [[-30, 168, 7], [18, 214, 9], [58, 132, 5]]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(peakX + offset, peakY + 30);
    ctx.quadraticCurveTo(
      peakX + offset * 2.1 + Math.sin(world.time * 0.7 + offset) * 4,
      peakY + 30 + length * 0.55,
      peakX + offset * 3.1,
      peakY + 30 + length,
    );
    ctx.stroke();
    ctx.strokeStyle = PALETTE.lavaHot;
    ctx.lineWidth = Math.max(2, width - 3);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.lava;
  }
  // Smoke plume bending with the same wind that pushes the plane.
  const wind = windNow(world);
  for (let i = 0; i < 16; i += 1) {
    const rise = (i / 16 + (world.time * 0.045) % (1 / 16)) % 1;
    const px = peakX + 6 + wind * rise * 260 + Math.sin(rise * 9 + world.time * 0.6) * 14;
    const py = peakY + 6 - rise * 138;
    const radius = 16 + rise * 74;
    ctx.fillStyle = `rgba(58, 42, 60, ${0.5 - rise * 0.34})`;
    ctx.beginPath();
    ctx.ellipse(px, py, radius * 1.35, radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ember sparks above the crater.
  ctx.fillStyle = PALETTE.lavaHot;
  for (let i = 0; i < 26; i += 1) {
    const phase = (world.time * 0.35 + i * 0.137) % 1;
    const ex = peakX + Math.sin(i * 12.9) * 34 + wind * phase * 90;
    const ey = peakY + 12 - phase * 96;
    ctx.globalAlpha = 1 - phase;
    ctx.fillRect(ex, ey, 3, 3);
  }
  ctx.globalAlpha = 1;
}

function drawRidgeLayer(ctx, world, seed, parallax, height, colour, alpha) {
  const scroll = world.plane.distanceNm * parallax + world.plane.x * parallax * 0.6;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-20, HORIZON_Y + 84);
  for (let sx = -20; sx <= VIEW_W + 20; sx += 16) {
    const h = ridgeHeight(seed, sx / 260 + scroll);
    const y = HORIZON_Y + 54 - h * height;
    ctx.lineTo(sx, y);
  }
  ctx.lineTo(VIEW_W + 20, HORIZON_Y + 84);
  ctx.closePath();
  ctx.fill();
  // Snow glints on the highest points of the far layer.
  if (seed === 11) {
    ctx.fillStyle = 'rgba(244, 233, 220, 0.75)';
    for (let sx = 0; sx <= VIEW_W; sx += 16) {
      const h = ridgeHeight(seed, sx / 260 + scroll);
      if (h > 0.72) {
        const y = HORIZON_Y + 54 - h * height;
        ctx.beginPath();
        ctx.moveTo(sx - 13, y + 15);
        ctx.lineTo(sx, y);
        ctx.lineTo(sx + 13, y + 15);
        ctx.lineTo(sx + 4, y + 9);
        ctx.lineTo(sx - 4, y + 12);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawValleyFloor(ctx, world) {
  const grad = ctx.createLinearGradient(0, HORIZON_Y + 40, 0, VIEW_H);
  grad.addColorStop(0, '#54304a');
  grad.addColorStop(0.4, PALETTE.ashField);
  grad.addColorStop(1, '#1d1226');
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON_Y + 40, VIEW_W, VIEW_H - HORIZON_Y - 40);
  // Contour bands sweeping toward the viewer sell the forward speed.
  const scroll = (world.plane.distanceNm * 2.4) % 1;
  for (let band = 0; band < 11; band += 1) {
    const t = ((band + scroll) / 11) % 1;
    const y = HORIZON_Y + 52 + Math.pow(t, 2.2) * (VIEW_H - HORIZON_Y - 40);
    ctx.strokeStyle = `rgba(255, 178, 116, ${0.05 + t * 0.16})`;
    ctx.lineWidth = 1 + t * 3;
    ctx.beginPath();
    for (let sx = -20; sx <= VIEW_W + 20; sx += 32) {
      const lateral = (sx - CENTRE_X) / CENTRE_X + world.plane.x * 0.4;
      const lift = terrainAt(world, lateral) * (14 + t * 66);
      const yy = y - lift * t;
      if (sx === -20) ctx.moveTo(sx, yy);
      else ctx.lineTo(sx, yy);
    }
    ctx.stroke();
  }
  // A meltwater river threading the valley, bright against the ash.
  ctx.strokeStyle = 'rgba(127, 212, 201, 0.8)';
  ctx.lineCap = 'round';
  for (let seg = 0; seg < 22; seg += 1) {
    const t0 = seg / 22;
    const t1 = (seg + 1) / 22;
    const riverX = (t) => CENTRE_X - 250 + Math.sin(t * 5.2 + world.plane.distanceNm * 1.4) * (30 + t * 150) - world.plane.x * t * 190;
    const riverY = (t) => HORIZON_Y + 58 + Math.pow(t, 1.9) * (VIEW_H - HORIZON_Y - 52);
    ctx.lineWidth = 1.5 + t0 * 13;
    ctx.globalAlpha = 0.25 + t0 * 0.6;
    ctx.beginPath();
    ctx.moveTo(riverX(t0), riverY(t0));
    ctx.lineTo(riverX(t1), riverY(t1));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  drawPineForest(ctx, world);
  drawLavaField(ctx, world);
}

function drawPineForest(ctx, world) {
  ctx.fillStyle = PALETTE.pine;
  for (let i = 0; i < 46; i += 1) {
    const lane = ((i * 37) % 100) / 100;
    const side = lane < 0.5 ? -1 : 1;
    const t = ((i * 0.173 + world.plane.distanceNm * 0.9) % 1 + 1) % 1;
    const x = CENTRE_X + side * (190 + lane * 620) * (0.25 + t) - world.plane.x * t * 240;
    const y = HORIZON_Y + 66 + Math.pow(t, 2) * 330;
    const size = 4 + t * 30;
    if (x < -40 || x > VIEW_W + 40) continue;
    ctx.beginPath();
    ctx.moveTo(x, y - size * 1.7);
    ctx.lineTo(x - size * 0.55, y);
    ctx.lineTo(x + size * 0.55, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - size * 0.07, y, size * 0.14, size * 0.34);
  }
}

function drawLavaField(ctx, world) {
  for (let i = 0; i < 12; i += 1) {
    const t = ((i * 0.29 + world.plane.distanceNm * 0.7) % 1 + 1) % 1;
    const x = CENTRE_X + 300 + ((i * 83) % 260) * (0.3 + t) - world.plane.x * t * 200;
    const y = HORIZON_Y + 70 + Math.pow(t, 2) * 310;
    const w = 12 + t * 120;
    const pulse = 0.65 + 0.35 * Math.sin(world.time * 2.4 + i * 1.7);
    ctx.fillStyle = `rgba(255, 110, 44, ${0.32 * pulse + t * 0.3})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, w * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 196, 107, ${0.5 * pulse})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.45, w * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEntities(ctx, world) {
  const sorted = [...world.entities].sort((a, b) => b.z - a.z);
  for (const entity of sorted) {
    const p = projectEntity(world, entity);
    if (entity.kind === 'ring') drawRing(ctx, world, entity, p, PALETTE.ringGold, 'RING');
    else if (entity.kind === 'base') drawBaseCamp(ctx, world, entity, p);
    else if (entity.kind === 'hiker') drawHikerFlare(ctx, world, entity, p);
    else if (entity.kind === 'fuel') drawFuelCache(ctx, world, entity, p);
    else if (entity.kind === 'ash') drawAshCloud(ctx, world, entity, p);
  }
}

function drawRing(ctx, world, entity, p, colour, label) {
  const radius = 86 * p.scale;
  const pulse = 1 + Math.sin(world.time * 4 + entity.wobble) * 0.04;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.strokeStyle = colour;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 16 * p.scale;
  ctx.beginPath();
  ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(2, 7 * p.scale);
  ctx.setLineDash([18 * p.scale, 10 * p.scale]);
  ctx.lineDashOffset = -world.time * 60 * p.scale;
  ctx.beginPath();
  ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Beacon lights around the rim.
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + world.time * 0.8;
    ctx.fillStyle = i % 2 ? '#fff3d6' : colour;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * radius * pulse, Math.sin(angle) * radius * pulse, Math.max(1.6, 5 * p.scale), 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.scale > 0.35) {
    ctx.fillStyle = colour;
    ctx.font = `700 ${Math.round(17 * p.scale)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, -radius * pulse - 12 * p.scale);
  }
  ctx.restore();
}

function drawBaseCamp(ctx, world, entity, p) {
  drawRing(ctx, world, entity, p, PALETTE.ringBase, 'BASE CAMP — DELIVER');
  // Runway strip beneath the ring, threshold bars and edge lights.
  const w = 250 * p.scale;
  const h = 34 * p.scale;
  const y = p.y + 104 * p.scale;
  ctx.save();
  ctx.translate(p.x, y);
  ctx.fillStyle = '#241a2e';
  ctx.beginPath();
  ctx.moveTo(-w * 0.32, -h);
  ctx.lineTo(w * 0.32, -h);
  ctx.lineTo(w * 0.62, h);
  ctx.lineTo(-w * 0.62, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4e9dc';
  for (let i = -2; i <= 2; i += 1) ctx.fillRect(i * w * 0.13 - 3 * p.scale, -h * 0.92, 6 * p.scale, h * 0.5);
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < 6; i += 1) {
    const t = i / 5;
    const lx = lerp(w * 0.34, w * 0.64, t);
    const ly = lerp(-h, h, t);
    ctx.beginPath();
    ctx.arc(-lx, ly, Math.max(1.5, 4 * p.scale), 0, Math.PI * 2);
    ctx.arc(lx, ly, Math.max(1.5, 4 * p.scale), 0, Math.PI * 2);
    ctx.fill();
  }
  // Rescue tents beside the strip.
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? '#e4572e' : '#f3ead9';
    ctx.beginPath();
    ctx.moveTo(side * w * 0.78, h * 0.7);
    ctx.lineTo(side * w * 0.92, h * 0.05);
    ctx.lineTo(side * w * 1.06, h * 0.7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawHikerFlare(ctx, world, entity, p) {
  const groundY = p.y + 46 * p.scale;
  // Flare smoke column: the thing you actually steer by.
  for (let i = 0; i < 7; i += 1) {
    const rise = i / 7;
    const sx = p.x + Math.sin(world.time * 2.2 + i * 1.3 + entity.seed) * 10 * p.scale + windNow(world) * rise * 44 * p.scale;
    const sy = groundY - rise * 150 * p.scale;
    ctx.fillStyle = `rgba(255, 93, 71, ${0.5 - rise * 0.36})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, (10 + rise * 26) * p.scale, (8 + rise * 18) * p.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const flicker = 0.8 + 0.2 * Math.sin(world.time * 23 + entity.seed);
  const glow = ctx.createRadialGradient(p.x, groundY, 2, p.x, groundY, 70 * p.scale);
  glow.addColorStop(0, `rgba(255, 150, 90, ${0.85 * flicker})`);
  glow.addColorStop(1, 'rgba(255, 93, 71, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(p.x - 72 * p.scale, groundY - 72 * p.scale, 144 * p.scale, 144 * p.scale);
  // Ledge, tent and the climber waving both arms.
  ctx.fillStyle = '#31203a';
  ctx.beginPath();
  ctx.ellipse(p.x, groundY + 10 * p.scale, 86 * p.scale, 18 * p.scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(p.x - 52 * p.scale, groundY + 6 * p.scale);
  ctx.lineTo(p.x - 30 * p.scale, groundY - 26 * p.scale);
  ctx.lineTo(p.x - 8 * p.scale, groundY + 6 * p.scale);
  ctx.closePath();
  ctx.fill();
  const wave = Math.sin(world.time * 6 + entity.seed) * 0.5;
  ctx.strokeStyle = '#ffe9c4';
  ctx.lineWidth = Math.max(1.6, 5 * p.scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x + 26 * p.scale, groundY - 22 * p.scale);
  ctx.lineTo(p.x + 26 * p.scale, groundY + 4 * p.scale);
  ctx.moveTo(p.x + 26 * p.scale, groundY - 16 * p.scale);
  ctx.lineTo(p.x + (12 + wave * 8) * p.scale, groundY - 34 * p.scale);
  ctx.moveTo(p.x + 26 * p.scale, groundY - 16 * p.scale);
  ctx.lineTo(p.x + (40 - wave * 8) * p.scale, groundY - 34 * p.scale);
  ctx.stroke();
  ctx.fillStyle = '#ffe9c4';
  ctx.beginPath();
  ctx.arc(p.x + 26 * p.scale, groundY - 29 * p.scale, Math.max(2, 7 * p.scale), 0, Math.PI * 2);
  ctx.fill();
  if (p.scale > 0.3) {
    ctx.fillStyle = '#ffb59d';
    ctx.font = `700 ${Math.round(16 * p.scale)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('CLIMBER — SKIM LOW', p.x, groundY - 118 * p.scale);
  }
}

function drawFuelCache(ctx, world, entity, p) {
  drawRing(ctx, world, entity, p, PALETTE.river, 'FUEL CACHE');
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(world.time * 3 + entity.seed) * 6 * p.scale);
  ctx.fillStyle = '#17352b';
  const w = 34 * p.scale;
  const h = 46 * p.scale;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = PALETTE.river;
  ctx.fillRect(-w / 2, -h * 0.12, w, h * 0.24);
  ctx.fillStyle = '#ffe9c4';
  ctx.font = `700 ${Math.round(20 * p.scale)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('F', 0, h * 0.14);
  ctx.restore();
}

function drawAshCloud(ctx, world, entity, p) {
  const radius = 92 * p.scale;
  for (let i = 0; i < 9; i += 1) {
    const angle = (i / 9) * Math.PI * 2 + entity.seed;
    const ox = Math.cos(angle) * radius * 0.55;
    const oy = Math.sin(angle) * radius * 0.34 + Math.sin(world.time * 1.6 + i) * 5 * p.scale;
    const r = radius * (0.42 + ((i * 29) % 10) / 26);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(74, 58, 76, 0.92)' : 'rgba(46, 34, 52, 0.94)';
    ctx.beginPath();
    ctx.ellipse(p.x + ox, p.y + oy, r * 1.3, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hot cinders inside the cloud warn you off before the label does.
  ctx.fillStyle = PALETTE.lava;
  for (let i = 0; i < 12; i += 1) {
    const cx = p.x + Math.sin(entity.seed + i * 2.7) * radius * 0.8;
    const cy = p.y + Math.cos(entity.seed + i * 3.9) * radius * 0.4;
    ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(world.time * 3 + i * 1.9));
    ctx.fillRect(cx, cy, Math.max(2, 4 * p.scale), Math.max(2, 4 * p.scale));
  }
  ctx.globalAlpha = 1;
  if (p.scale > 0.32) {
    ctx.fillStyle = '#ffb59d';
    ctx.font = `700 ${Math.round(16 * p.scale)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('ASH CLOUD', p.x, p.y - radius * 0.92);
  }
}

function drawParticles(ctx, world) {
  for (const particle of world.particles) {
    const sx = CENTRE_X + particle.x * 372;
    const sy = 512 - particle.alt * 288;
    ctx.globalAlpha = clamp(1 - particle.age / particle.life, 0, 1);
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(sx, sy, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// The rescue plane from behind and slightly above: high wing, orange trim,
// red cross on the tail, blurred prop disc and lit navigation lights.
export function drawPlane(ctx, world) {
  const pos = planeScreenPos(world);
  const plane = world.plane;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(plane.bank * 0.82);
  const squash = 1 - Math.abs(plane.pitch) * 0.35;
  ctx.scale(1, squash);
  // Soft shadow blob far below sells altitude.
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 14, 0.35)';
  ctx.beginPath();
  ctx.ellipse(pos.x + 26, 648 - plane.alt * 60, 96 - plane.alt * 34, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(plane.bank * 0.82);
  ctx.scale(1, squash);
  // Main wing with orange tips and aileron shading.
  const wingGrad = ctx.createLinearGradient(-196, 0, 196, 0);
  wingGrad.addColorStop(0, PALETTE.planeTrim);
  wingGrad.addColorStop(0.14, PALETTE.planeBody);
  wingGrad.addColorStop(0.5, '#fff7e8');
  wingGrad.addColorStop(0.86, PALETTE.planeBody);
  wingGrad.addColorStop(1, PALETTE.planeTrim);
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-198, 26);
  ctx.quadraticCurveTo(-120, -6, -34, -14);
  ctx.lineTo(34, -14);
  ctx.quadraticCurveTo(120, -6, 198, 26);
  ctx.quadraticCurveTo(120, 34, 30, 30);
  ctx.lineTo(-30, 30);
  ctx.quadraticCurveTo(-120, 34, -198, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(43, 33, 53, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Wing struts down to the fuselage.
  ctx.strokeStyle = PALETTE.planeDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-118, 22);
  ctx.lineTo(-30, 66);
  ctx.moveTo(118, 22);
  ctx.lineTo(30, 66);
  ctx.stroke();
  // Fuselage tapering toward the tail, which faces the camera.
  const bodyGrad = ctx.createLinearGradient(0, -64, 0, 92);
  bodyGrad.addColorStop(0, '#fff7e8');
  bodyGrad.addColorStop(0.55, PALETTE.planeBody);
  bodyGrad.addColorStop(1, '#cbb99e');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, -70);
  ctx.quadraticCurveTo(40, -58, 42, -6);
  ctx.quadraticCurveTo(40, 54, 24, 88);
  ctx.quadraticCurveTo(0, 100, -24, 88);
  ctx.quadraticCurveTo(-40, 54, -42, -6);
  ctx.quadraticCurveTo(-40, -58, 0, -70);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(43, 33, 53, 0.45)';
  ctx.stroke();
  // Orange cheatline and cabin windows.
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.fillRect(-41, 8, 82, 13);
  ctx.fillStyle = '#20303e';
  for (const wx of [-26, -9, 9, 26]) {
    ctx.beginPath();
    ctx.ellipse(wx, -22, 7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 233, 196, 0.85)';
    ctx.beginPath();
    ctx.ellipse(wx - 2, -26, 2.6, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#20303e';
  }
  // Tailplane and fin with the rescue cross.
  ctx.fillStyle = PALETTE.planeBody;
  ctx.beginPath();
  ctx.moveTo(-88, 84);
  ctx.quadraticCurveTo(0, 66, 88, 84);
  ctx.quadraticCurveTo(0, 100, -88, 84);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.beginPath();
  ctx.moveTo(-9, 92);
  ctx.lineTo(-6, 30);
  ctx.quadraticCurveTo(0, 18, 8, 30);
  ctx.lineTo(11, 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff7e8';
  ctx.fillRect(-3.5, 40, 7, 26);
  ctx.fillRect(-11, 49.5, 22, 7);
  // Fixed gear with tundra tyres and skis for ash-field strips.
  ctx.strokeStyle = PALETTE.planeDark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-30, 62);
  ctx.lineTo(-58, 104);
  ctx.moveTo(30, 62);
  ctx.lineTo(58, 104);
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#1c1524';
    ctx.beginPath();
    ctx.ellipse(side * 62, 112, 15, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.planeTrim;
    ctx.beginPath();
    ctx.arc(side * 62, 112, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8d7d8a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(side * 62 - 34, 132);
    ctx.quadraticCurveTo(side * 62, 126, side * 62 + 40, 130);
    ctx.stroke();
  }
  // Propeller disc ahead of the nose, above the wing line.
  ctx.save();
  ctx.translate(0, -78);
  ctx.fillStyle = 'rgba(240, 230, 214, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 74, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(Math.sin(plane.propAngle) * 0.12);
  ctx.fillStyle = 'rgba(43, 33, 53, 0.75)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 40, 0, 38, 6.5, side * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Navigation lights: red port, green starboard, white tail strobe.
  const strobe = Math.sin(world.time * 7) > 0.86;
  for (const [lx, colour] of [[-196, '#ff4d4d'], [196, '#52e07a']]) {
    const glow = ctx.createRadialGradient(lx, 26, 1, lx, 26, 22);
    glow.addColorStop(0, colour);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 22, 4, 44, 44);
  }
  if (strobe) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 96, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawVignette(ctx) {
  const grad = ctx.createRadialGradient(CENTRE_X, VIEW_H / 2, VIEW_H * 0.42, CENTRE_X, VIEW_H / 2, VIEW_H * 0.95);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(12, 5, 16, 0.42)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
