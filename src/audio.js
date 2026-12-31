const MUSIC_LEVEL = 0.95;

// "Blueprint of Grace", the Technofocus song, plays on repeat. The built-in music below is only a backup.
const SONG_URL = './blueprint_of_grace.mp3';
const SONG_LEVEL = 0.6;

// Energetic 120 BPM corporate New Year celebration progression: A -> F#m -> D -> E
const BPM = 120;
const STEP_MS = (60 / BPM / 2) * 1000; // 8th-note grid = 250ms per step
const STEPS_PER_BAR = 8;

const BASS_ROOTS = [110.0, 92.5, 73.42, 82.41]; // A2, F#2, D2, E2
const CHORDS = [
  [220.0, 277.18, 329.63, 440.0], // A major
  [185.0, 220.0, 277.18, 369.99], // F#m
  [146.83, 220.0, 293.66, 369.99], // D major
  [164.81, 207.65, 246.94, 329.63], // E major
];
const MELODY_ARPS = [
  [554.37, 659.25, 880.0, 659.25, 554.37, 880.0, 987.77, 880.0],
  [554.37, 739.99, 880.0, 739.99, 554.37, 880.0, 739.99, 659.25],
  [587.33, 739.99, 880.0, 1108.73, 880.0, 739.99, 659.25, 587.33],
  [659.25, 830.61, 987.77, 1108.73, 987.77, 830.61, 739.99, 659.25],
];

function createNoiseBuffer(ctx, duration = 0.25) {
  const len = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

export function createAtriumAudio() {
  let ctx = null;
  let masterGain = null;
  let noiseBuf = null;
  let stepTimer = null;
  let stepIndex = 0;
  let isPlaying = false;
  let isMuted = false;

  // Every visit starts with music on. The choice lasts for this visit only.
  let preferMuted = isMuted;
  let songGain = null;
  let songFailed = false;
  let songPauseTimer = null;

  const song = new Audio();
  song.loop = true;
  song.preload = 'auto';
  song.addEventListener('error', () => {
    songFailed = true;
    if (isPlaying && !isMuted) beginBackup();
  });
  song.src = SONG_URL;

  function playSong() {
    window.clearTimeout(songPauseTimer);
    if (songFailed || isMuted || !song.paused) return;
    song.play().catch((err) => {
      // The browser wants a click first (wake() tries again), or the file cannot be played
      if (err.name === 'NotSupportedError') {
        songFailed = true;
        beginBackup();
      }
    });
  }

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    ctx = new AudioCtx();
    noiseBuf = createNoiseBuffer(ctx, 0.35);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 16;
    compressor.ratio.value = 4.5;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.18;

    masterGain = ctx.createGain();
    masterGain.gain.value = isMuted ? 0 : MUSIC_LEVEL;

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);
    songGain = ctx.createGain();
    songGain.gain.value = SONG_LEVEL;
    ctx.createMediaElementSource(song).connect(songGain);
    songGain.connect(masterGain);
    return ctx;
  }

  function triggerKick(t) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(148, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.55, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  function triggerClap(t) {
    if (!noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1650;
    bp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    src.connect(bp);
    bp.connect(g);
    g.connect(masterGain);
    src.start(t);
    src.stop(t + 0.15);
  }

  function triggerHat(t, accent = false) {
    if (!noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = accent ? 6500 : 8200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(accent ? 0.11 : 0.055, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (accent ? 0.085 : 0.042));
    src.connect(hp);
    hp.connect(g);
    g.connect(masterGain);
    src.start(t);
    src.stop(t + 0.1);
  }

  function triggerBass(freq, t, dur = 0.2) {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, t);
    lp.frequency.exponentialRampToValueAtTime(160, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  function triggerChordStab(freqs, t, dur = 0.34) {
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2800, t);
      lp.frequency.exponentialRampToValueAtTime(850, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    });
  }

  function triggerLeadPluck(freq, t, vol = 0.11, dur = 0.22) {
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq * 2.0, t);
    const subG = ctx.createGain();
    subG.gain.value = 0.22;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    sub.connect(subG);
    subG.connect(g);
    g.connect(masterGain);
    osc.start(t);
    sub.start(t);
    osc.stop(t + dur + 0.04);
    sub.stop(t + dur + 0.04);
  }

  function playStep() {
    if (!ctx || !isPlaying || ctx.state !== 'running') return;
    const now = ctx.currentTime + 0.02;
    const stepInBar = stepIndex % STEPS_PER_BAR;
    const barIdx = Math.floor(stepIndex / STEPS_PER_BAR) % CHORDS.length;
    stepIndex += 1;

    // 4-on-the-floor energetic celebration beat
    if (stepInBar % 2 === 0) {
      triggerKick(now);
    } else {
      triggerHat(now, true); // crisp off-beat open hi-hat groove!
      triggerBass(BASS_ROOTS[barIdx], now, 0.19);
    }
    if (stepInBar === 2 || stepInBar === 6) {
      triggerClap(now);
    }
    if (stepInBar % 2 === 0) {
      triggerHat(now, false);
    }

    // Uplifting pulsing synth chord stabs
    if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6) {
      triggerChordStab(CHORDS[barIdx], now, stepInBar === 0 ? 0.36 : 0.24);
    }

    // Bright celebratory lead arpeggio on every 8th note
    const note = MELODY_ARPS[barIdx][stepInBar];
    triggerLeadPluck(note, now, stepInBar % 2 === 0 ? 0.115 : 0.08, 0.24);
  }

  function beginBackup() {
    if (stepTimer) return;
    playStep();
    stepTimer = window.setInterval(playStep, STEP_MS);
  }

  function beginLoop() {
    isPlaying = true;
    if (songFailed) beginBackup();
    else playSong();
  }

  function start() {
    const audioCtx = ensureContext();
    if (!audioCtx) return false;
    playSong(); // inside the visitor's click, which some browsers require
    const activate = () => {
      if (masterGain) {
        const t = audioCtx.currentTime;
        masterGain.gain.cancelScheduledValues(t);
        masterGain.gain.linearRampToValueAtTime(isMuted ? 0 : MUSIC_LEVEL, t + 0.25);
      }
      beginLoop();
    };
    if (audioCtx.state === 'running') activate();
    else audioCtx.resume().then(activate).catch(() => {});
    return true;
  }

  // Only the visitor's own choice is remembered. The film pauses music with { remember: false }.
  function setMuted(muted, { remember = true } = {}) {
    isMuted = Boolean(muted);
    if (remember) preferMuted = isMuted;
    if (!ctx || !masterGain) {
      if (!isMuted) start();
      return isMuted;
    }
    const apply = () => {
      const t = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(t);
      masterGain.gain.linearRampToValueAtTime(isMuted ? 0 : MUSIC_LEVEL, t + 0.2);
      window.clearTimeout(songPauseTimer);
      if (isMuted) songPauseTimer = window.setTimeout(() => song.pause(), 260); // carries on from here later
      else beginLoop();
    };
    if (ctx.state === 'suspended' && !isMuted) ctx.resume().then(apply).catch(() => {});
    else apply();
    return isMuted;
  }

  function playChime() {
    if (isMuted) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const trigger = () => {
      const now = audioCtx.currentTime + 0.01;
      [554.37, 659.25, 880.0, 1108.73].forEach((f, i) => {
        triggerLeadPluck(f, now + i * 0.065, 0.14, 0.55);
      });
    };
    if (audioCtx.state === 'running') trigger();
    else audioCtx.resume().then(trigger).catch(() => {});
  }

  function playFireworkSound() {
    if (isMuted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;
    const trigger = () => {
      const now = audioCtx.currentTime;
      const boom = audioCtx.createOscillator();
      const bg = audioCtx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(145, now);
      boom.frequency.exponentialRampToValueAtTime(36, now + 0.36);
      bg.gain.setValueAtTime(0.0001, now);
      bg.gain.linearRampToValueAtTime(0.42, now + 0.012);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      boom.connect(bg);
      bg.connect(masterGain);
      boom.start(now);
      boom.stop(now + 0.45);

      if (noiseBuf) {
        const src = audioCtx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2400;
        bp.Q.value = 0.7;
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.0001, now + 0.02);
        ng.gain.linearRampToValueAtTime(0.18, now + 0.04);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(masterGain);
        src.start(now + 0.02);
        src.stop(now + 0.36);
      }
    };
    if (audioCtx.state === 'running') trigger();
    else audioCtx.resume().then(trigger).catch(() => {});
  }

  /** Browsers can pause sound until the visitor clicks. Call this on any click or key press. */
  function wake() {
    if (!isMuted && (!ctx || ctx.state !== 'running' || !isPlaying || (!songFailed && song.paused))) start();
  }

  return {
    start,
    wake,
    setMuted,
    toggleMute: () => setMuted(!isMuted),
    restorePreference: () => setMuted(preferMuted, { remember: false }),
    isMuted: () => isMuted,
    getSongTime: () => (songFailed || isMuted || song.paused ? null : song.currentTime),
    getState: () => ({ contextState: ctx ? ctx.state : 'uninitialized', isPlaying, isMuted }),
    playChime,
    playFireworkSound,
    dispose() {
      isPlaying = false;
      window.clearInterval(stepTimer);
      song.pause();
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
