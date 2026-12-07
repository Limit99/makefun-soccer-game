// Synthesised WebAudio sounds — no audio files, no network. Everything is a
// short oscillator or filtered-noise burst, built lazily on the first user
// gesture so a headless load never throws.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let crowdGain = null;
  let crowdSource = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // A quiet looping crowd bed: filtered noise, always on once created.
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      crowdSource = ctx.createBufferSource();
      crowdSource.buffer = buffer;
      crowdSource.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.6;
      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.015;
      crowdSource.connect(filter).connect(crowdGain).connect(ctx.destination);
      crowdSource.start();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + seconds);
      gain.gain.setValueAtTime(volume, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + seconds);
    } catch {
      // Audio is decoration; a failure must never break the game.
    }
  }

  function noiseBurst(seconds, volume, freq) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq || 900;
      const gain = ac.createGain();
      gain.gain.value = volume;
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start();
    } catch {
      // Audio is decoration; a failure must never break the game.
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.015;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** A boot kick: pitch rises with power 0..1. */
    kick(power) {
      tone(150 + 90 * power, 0.09, 'triangle', 0.35, 55);
      noiseBurst(0.05, 0.12, 1400);
    },
    pass() {
      tone(210, 0.07, 'triangle', 0.22, 120);
    },
    bounce() {
      tone(95, 0.06, 'sine', 0.16, 60);
    },
    whistle(long) {
      tone(2350, long ? 0.9 : 0.28, 'square', 0.1);
      tone(2480, long ? 0.9 : 0.28, 'square', 0.07);
    },
    /** The crowd roars: noise swell plus a rising chord, and the bed lifts. */
    cheer() {
      noiseBurst(1.4, 0.5, 750);
      tone(523, 0.7, 'sine', 0.14, 784);
      tone(659, 0.7, 'sine', 0.12, 988);
      if (crowdGain && !muted) {
        crowdGain.gain.setValueAtTime(0.06, ctx.currentTime);
        crowdGain.gain.exponentialRampToValueAtTime(0.015, ctx.currentTime + 3);
      }
    },
  };
}
