// STARLIGHT SALVAGE — sound, synthesized with WebAudio.
// No audio files: every effect is an oscillator or a burst of filtered
// noise built at runtime, so the game ships no sound assets at all.
// Audio starts on the first key or click, as browsers require.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let thrustNodes = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  // Unlock audio on a user gesture (key or click).
  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol = 0.2, filterFreq = 800, delay = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  // A soft engine hum while thrusting. Call every frame with true or
  // false; it starts and stops the loop for you.
  function setThrust(on) {
    if (!ensure()) return;
    if (on && !muted && !thrustNodes) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 55;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.15);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start();
      thrustNodes = { osc, gain };
    } else if (!on && thrustNodes) {
      const { osc, gain } = thrustNodes;
      thrustNodes = null;
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.12);
      osc.stop(ctx.currentTime + 0.15);
    }
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (muted) setThrust(false);
      return muted;
    },
    setThrust,
    // Two-note pickup blip.
    pickup() {
      tone(660, 0.09, 'sine', 0.16);
      tone(990, 0.12, 'sine', 0.16, null, 0.07);
    },
    // Survey finished: a small rising chime.
    survey() {
      tone(523, 0.14, 'sine', 0.18);
      tone(659, 0.14, 'sine', 0.18, null, 0.1);
      tone(784, 0.22, 'sine', 0.2, null, 0.2);
    },
    // A survey tick while the scan runs.
    tick() {
      tone(880, 0.05, 'square', 0.05);
    },
    // Hull hit: a low thud.
    hit() {
      tone(90, 0.25, 'sine', 0.3, 45);
      noise(0.18, 0.18, 500);
    },
    // Repulsor pulse: a soft whoosh.
    pulse() {
      noise(0.3, 0.14, 1200);
      tone(220, 0.25, 'sine', 0.1, 440);
    },
    // Docking clunk.
    dock() {
      tone(180, 0.12, 'triangle', 0.2);
      tone(240, 0.16, 'triangle', 0.18, null, 0.1);
    },
    // Victory fanfare.
    victory() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, null, i * 0.13));
    },
    // Ship lost: a falling drone.
    gameOver() {
      tone(220, 0.9, 'sawtooth', 0.16, 55);
      noise(0.7, 0.14, 300);
    },
    // Distress beacon.
    beacon() {
      tone(440, 0.15, 'sine', 0.14);
      tone(440, 0.15, 'sine', 0.14, null, 0.25);
    },
  };
}
