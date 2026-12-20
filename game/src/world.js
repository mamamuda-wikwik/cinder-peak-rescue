// The sortie simulation: flight model, weather, spawning, pickups,
// deliveries, damage and mission flow for Cinder Peak Rescue.

import { FLIGHT, MISSIONS, SCORE } from './config.js';
import { approach, clamp, makeRng, ridgeHeight } from './random.js';

export const PHASE = {
  title: 'title',
  briefing: 'briefing',
  flying: 'flying',
  landed: 'landed',
  crashed: 'crashed',
  complete: 'complete',
};

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    rng,
    seed,
    phase: PHASE.title,
    time: 0,
    missionIndex: 0,
    score: 0,
    bestCombo: 0,
    combo: 0,
    message: '',
    messageUntil: 0,
    warning: '',
    entities: [],
    particles: [],
    spawnTimer: 1.2,
    gustPhase: rng.range(0, Math.PI * 2),
    shake: 0,
    flash: 0,
    plane: freshPlane(),
    sortie: freshSortie(MISSIONS[0]),
  };
  return world;
}

function freshPlane() {
  return {
    x: 0, // lateral position across the valley, -1..1
    alt: 0.52, // normalised altitude, 0 at the ash floor, 1 at the ceiling
    bank: 0,
    pitch: 0,
    throttle: FLIGHT.cruiseThrottle,
    speedKt: 128,
    headingDeg: 42,
    verticalFpm: 0,
    propAngle: 0,
    distanceNm: 0,
  };
}

function freshSortie(mission) {
  return {
    rescued: 0,
    aboard: 0,
    delivered: 0,
    ringsFlown: 0,
    fuel: 1,
    hull: 1,
    clockLeft: mission.minutes * 60,
    cleanSeconds: 0,
    ashHits: 0,
  };
}

export function missionOf(world) {
  return MISSIONS[Math.min(world.missionIndex, MISSIONS.length - 1)];
}

export function startMission(world, index) {
  world.missionIndex = clamp(index, 0, MISSIONS.length - 1);
  world.plane = freshPlane();
  world.sortie = freshSortie(missionOf(world));
  world.entities.length = 0;
  world.particles.length = 0;
  world.spawnTimer = 0.7;
  world.combo = 0;
  world.phase = PHASE.flying;
  say(world, missionOf(world).name, 3.2);
}

export function say(world, text, seconds = 2.4) {
  world.message = text;
  world.messageUntil = world.time + seconds;
}

export function altitudeFt(plane) {
  return Math.round(FLIGHT.floorFt + plane.alt * (FLIGHT.ceilingFt - FLIGHT.floorFt));
}

export function windNow(world) {
  const mission = missionOf(world);
  const slow = Math.sin(world.time * 0.21 + world.gustPhase);
  const gust = Math.sin(world.time * 1.7 + world.gustPhase * 2.3) * 0.35;
  return (slow + gust) * mission.wind;
}

function spawnEntity(world) {
  const mission = missionOf(world);
  const rng = world.rng;
  const sortie = world.sortie;
  const needPickup = sortie.rescued + sortie.aboard < mission.rescue;
  const roll = rng.next();
  let kind = 'ring';
  if (sortie.aboard > 0 && roll < 0.3) kind = 'base';
  else if (needPickup && sortie.aboard < FLIGHT.cabinSeats && roll < 0.52) kind = 'hiker';
  else if (roll < 0.52 + mission.ash * 0.16) kind = 'ash';
  else if (sortie.fuel < 0.45 && roll > 0.9) kind = 'fuel';
  else if (roll > 0.94) kind = 'fuel';
  const entity = {
    kind,
    x: rng.range(-0.78, 0.78),
    alt: kind === 'hiker' ? rng.range(0.04, 0.16) : rng.range(0.22, 0.86),
    z: 1,
    seed: rng.range(0, 1000),
    judged: false,
    wobble: rng.range(0, Math.PI * 2),
  };
  if (kind === 'base') {
    entity.x = rng.range(-0.3, 0.3);
    entity.alt = rng.range(0.18, 0.34);
  }
  world.entities.push(entity);
}

function burst(world, x, alt, colour, count, speed = 0.35) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng.range(0, Math.PI * 2);
    world.particles.push({
      x,
      alt,
      vx: Math.cos(angle) * speed * world.rng.range(0.3, 1),
      vy: Math.sin(angle) * speed * world.rng.range(0.3, 1),
      life: world.rng.range(0.5, 1.1),
      age: 0,
      colour,
      size: world.rng.range(2, 5),
    });
  }
}

function judgeEntity(world, entity, events) {
  const plane = world.plane;
  const sortie = world.sortie;
  const dx = Math.abs(entity.x - plane.x);
  const dy = Math.abs(entity.alt - plane.alt);
  if (entity.kind === 'ring') {
    if (dx < 0.24 && dy < 0.2) {
      world.combo += 1;
      world.bestCombo = Math.max(world.bestCombo, world.combo);
      const points = SCORE.ring + world.combo * 15;
      world.score += points;
      sortie.ringsFlown += 1;
      say(world, `Ring clean  +${points}`, 1.6);
      burst(world, entity.x, entity.alt, '#ffd166', 22);
      events.push('ring');
    } else {
      world.combo = 0;
      say(world, 'Ring missed — line up earlier', 1.6);
      events.push('miss');
    }
  } else if (entity.kind === 'hiker') {
    if (dx < 0.3 && plane.alt < 0.3) {
      sortie.aboard += 1;
      sortie.rescued += 1;
      world.score += SCORE.pickup;
      say(world, `Climber aboard (${sortie.aboard}/${FLIGHT.cabinSeats})  +${SCORE.pickup}`, 2.2);
      burst(world, entity.x, entity.alt + 0.05, '#ff8a5c', 26);
      events.push('pickup');
    } else {
      say(world, 'Too high or too wide — skim the flare', 2);
      events.push('miss');
    }
  } else if (entity.kind === 'base') {
    if (dx < 0.34 && dy < 0.26 && sortie.aboard > 0) {
      const points = SCORE.delivery * sortie.aboard;
      world.score += points;
      sortie.delivered += sortie.aboard;
      sortie.aboard = 0;
      sortie.fuel = Math.min(1, sortie.fuel + 0.35);
      sortie.hull = Math.min(1, sortie.hull + 0.12);
      say(world, `Delivered to base camp  +${points}`, 2.4);
      burst(world, entity.x, entity.alt, '#8be28b', 34);
      events.push('delivery');
    } else if (sortie.aboard > 0) {
      say(world, 'Base ring missed — passengers still aboard', 2);
      events.push('miss');
    }
  } else if (entity.kind === 'fuel') {
    if (dx < 0.26 && dy < 0.22) {
      sortie.fuel = Math.min(1, sortie.fuel + 0.3);
      world.score += SCORE.fuelCan;
      say(world, 'Fuel cache snagged  +30% tank', 2);
      burst(world, entity.x, entity.alt, '#7fd4c9', 20);
      events.push('fuel');
    }
  } else if (entity.kind === 'ash') {
    if (dx < 0.3 && dy < 0.24) {
      sortie.hull -= 0.16;
      sortie.ashHits += 1;
      world.combo = 0;
      world.shake = 1;
      world.flash = 0.7;
      say(world, 'Ash ingestion — hull and engine suffering', 2.2);
      burst(world, plane.x, plane.alt, '#8d7d8a', 30, 0.5);
      events.push('ash');
    }
  }
}

export function updateWorld(world, controls, throttleDelta, dt) {
  const events = [];
  world.time += dt;
  world.shake = Math.max(0, world.shake - dt * 2.2);
  world.flash = Math.max(0, world.flash - dt * 1.8);
  for (const particle of world.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.alt += particle.vy * dt - dt * 0.05;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);
  if (world.phase !== PHASE.flying) return events;

  const plane = world.plane;
  const sortie = world.sortie;
  const mission = missionOf(world);

  plane.throttle = clamp(plane.throttle + throttleDelta, FLIGHT.minThrottle, FLIGHT.maxThrottle);
  const targetBank = controls.bank * FLIGHT.bankLimitRad;
  plane.bank = approach(plane.bank, targetBank, dt * 2.6);
  const targetPitch = controls.pitch * FLIGHT.pitchLimitRad;
  plane.pitch = approach(plane.pitch, targetPitch, dt * 2.1);

  const brakeDrag = controls.brake ? 34 : 0;
  const climbDrag = Math.max(0, plane.pitch) * 46;
  const diveGain = Math.max(0, -plane.pitch) * 38;
  const targetSpeed = 52 + plane.throttle * 168 - brakeDrag - climbDrag + diveGain;
  plane.speedKt = approach(plane.speedKt, targetSpeed, dt * 26);
  plane.headingDeg = (plane.headingDeg + Math.sin(plane.bank) * dt * 26 + 360) % 360;
  plane.x = clamp(plane.x + Math.sin(plane.bank) * dt * 0.85 + windNow(world) * dt * 0.055, -1.05, 1.05);
  const lift = clamp((plane.speedKt - FLIGHT.stallSpeedKt) / 70, 0, 1.25);
  const climbRate = plane.pitch * 0.34 * lift - (plane.speedKt < FLIGHT.stallSpeedKt ? 0.16 : 0);
  const beforeAlt = plane.alt;
  plane.alt = clamp(plane.alt + climbRate * dt, 0.015, 1);
  plane.verticalFpm = Math.round(((plane.alt - beforeAlt) / Math.max(dt, 0.001)) * 9800);
  plane.propAngle += dt * (14 + plane.throttle * 46);
  plane.distanceNm += (plane.speedKt / 3600) * dt;

  sortie.fuel = Math.max(0, sortie.fuel - dt / (FLIGHT.tankMinutes * 60) * (0.55 + plane.throttle));
  sortie.clockLeft -= dt;
  sortie.cleanSeconds += dt;
  if (sortie.cleanSeconds >= 60) {
    sortie.cleanSeconds -= 60;
    world.score += SCORE.cleanMinute;
    say(world, `Clean minute bonus  +${SCORE.cleanMinute}`, 1.8);
  }

  world.warning = '';
  if (plane.speedKt < FLIGHT.stallSpeedKt + 6) world.warning = 'STALL — nose down, add throttle';
  else if (plane.alt < 0.09) world.warning = 'TERRAIN — climb or commit to the flare';
  else if (sortie.fuel < 0.18) world.warning = 'LOW FUEL — find a cache or the base ring';
  else if (sortie.hull < 0.3) world.warning = 'HULL CRITICAL — one more ash cloud ends it';
  else if (Math.abs(windNow(world)) > 0.85) world.warning = 'GUST FRONT — crab into the wind';

  world.spawnTimer -= dt * (0.7 + plane.throttle * 0.7);
  if (world.spawnTimer <= 0) {
    spawnEntity(world);
    world.spawnTimer = world.rng.range(1.5, 2.6) / (0.75 + mission.ash * 0.25);
  }
  const closing = dt * (0.16 + plane.throttle * 0.17) * (plane.speedKt / 130);
  for (const entity of world.entities) {
    entity.z -= closing;
    entity.wobble += dt * 2;
    if (entity.kind === 'ash') entity.x += windNow(world) * dt * 0.03;
    if (!entity.judged && entity.z <= 0) {
      entity.judged = true;
      judgeEntity(world, entity, events);
    }
  }
  world.entities = world.entities.filter((entity) => entity.z > -0.08);

  if (plane.alt <= 0.02 && plane.speedKt > 96) {
    sortie.hull -= dt * 0.5;
    world.shake = Math.max(world.shake, 0.6);
    world.warning = 'SCRAPING THE ASH FIELD';
  }
  if (sortie.hull <= 0 || sortie.fuel <= 0 || sortie.clockLeft <= 0) {
    world.phase = PHASE.crashed;
    world.shake = 1.4;
    events.push('crash');
    return events;
  }
  if (sortie.delivered >= mission.rescue) {
    world.score += SCORE.missionBonus + Math.round(sortie.fuel * 400) + Math.round(sortie.hull * 300);
    world.phase = world.missionIndex + 1 >= MISSIONS.length ? PHASE.complete : PHASE.landed;
    events.push('mission-complete');
  }
  return events;
}

// Terrain height under a lateral position, for the near-slope silhouette
// and the terrain warning. Scrolls with distance flown.
export function terrainAt(world, x) {
  const scroll = world.plane.distanceNm * 0.55;
  return ridgeHeight(world.seed % 977, x * 1.7 + scroll) * 0.5 + Math.abs(x) * 0.34;
}
