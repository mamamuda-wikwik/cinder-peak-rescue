// Seeded randomness and smooth ridge noise. A fixed seed makes the
// screenshot scenes reproducible; free flight seeds from the clock.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      state >>>= 0;
      return state / 4294967296;
    },
    range(lo, hi) {
      return lo + this.next() * (hi - lo);
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length) % list.length];
    },
    chance(p) {
      return this.next() < p;
    },
  };
}

// One-dimensional value noise with a handful of octaves: mountain silhouettes
// that scroll without ever repeating inside a single sortie.
export function ridgeHeight(seed, x) {
  let total = 0;
  let amp = 1;
  let freq = 1;
  let norm = 0;
  for (let octave = 0; octave < 4; octave += 1) {
    const scaled = x * freq;
    const cell = Math.floor(scaled);
    const frac = scaled - cell;
    const smooth = frac * frac * (3 - 2 * frac);
    const a = hashCell(seed + octave * 101, cell);
    const b = hashCell(seed + octave * 101, cell + 1);
    total += amp * (a + (b - a) * smooth);
    norm += amp;
    amp *= 0.52;
    freq *= 2.13;
  }
  return total / norm;
}

function hashCell(seed, cell) {
  let h = (seed * 374761393 + cell * 668265263) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function approach(value, target, step) {
  if (value < target) return Math.min(target, value + step);
  return Math.max(target, value - step);
}
