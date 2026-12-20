// Synthesised sound: a puttering rescue-plane engine whose pitch follows
// the throttle, wind rush, and short chimes for rings, pickups and alarms.
// No audio files — everything is oscillators and filtered noise, started
// only after the pilot's first gesture so browsers allow it.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let master = null;

  function start() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);

    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 72;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(master);
    engineOsc.start();

    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const wind = ctx.createBufferSource();
    wind.buffer = noiseBuffer;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 900;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    wind.connect(windFilter).connect(windGain).connect(master);
    wind.start();
  }

  function update(throttle, speedKt, flying) {
    if (!ctx) return;
    const t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(58 + throttle * 74, t, 0.08);
    engineGain.gain.setTargetAtTime(flying ? 0.05 + throttle * 0.075 : 0.012, t, 0.12);
    windGain.gain.setTargetAtTime(flying ? Math.min(0.11, speedKt / 1900) : 0.008, t, 0.2);
  }

  function tone(freq, seconds, type = 'sine', gain = 0.16, delay = 0) {
    if (!ctx) return;
    const startAt = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);
    amp.gain.setValueAtTime(0, startAt);
    amp.gain.linearRampToValueAtTime(gain, startAt + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, startAt + seconds);
    osc.connect(amp).connect(master);
    osc.start(startAt);
    osc.stop(startAt + seconds + 0.05);
  }

  function event(name) {
    if (!ctx) return;
    if (name === 'ring') {
      tone(880, 0.22);
      tone(1318, 0.3, 'sine', 0.13, 0.07);
    } else if (name === 'pickup') {
      tone(523, 0.2, 'triangle', 0.18);
      tone(784, 0.26, 'triangle', 0.18, 0.1);
      tone(1046, 0.34, 'triangle', 0.16, 0.2);
    } else if (name === 'delivery') {
      [659, 784, 988, 1318].forEach((freq, i) => tone(freq, 0.34, 'triangle', 0.17, i * 0.11));
    } else if (name === 'fuel') {
      tone(440, 0.18, 'square', 0.07);
      tone(660, 0.24, 'square', 0.07, 0.09);
    } else if (name === 'ash') {
      tone(140, 0.5, 'sawtooth', 0.2);
      tone(98, 0.6, 'sawtooth', 0.18, 0.06);
    } else if (name === 'miss') {
      tone(330, 0.2, 'sine', 0.1);
      tone(262, 0.28, 'sine', 0.1, 0.1);
    } else if (name === 'crash') {
      tone(82, 1.1, 'sawtooth', 0.26);
      tone(55, 1.4, 'triangle', 0.24, 0.1);
    } else if (name === 'mission-complete') {
      [523, 659, 784, 1046, 1318].forEach((freq, i) => tone(freq, 0.5, 'triangle', 0.18, i * 0.14));
    }
  }

  return { start, update, event };
}
