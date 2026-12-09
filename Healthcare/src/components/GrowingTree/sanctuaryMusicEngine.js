/**
 * Lush Studio-Reverb Sanctuary Ambient Music Engine for The Growing Tree.
 * Uses Web Audio API with a generated stereo concert-hall ConvolverNode reverb,
 * warm low-pass filtering, human-velocity felt piano synthesis, airy string pads,
 * pentatonic harp arpeggios, and optional real rain ambience (/sounds/rain_ambient.mp3).
 */

export const SANCTUARY_TRACKS = [
  { id: "morning", label: "Morning Sanctuary", subtitle: "Warm Ghibli Felt Piano & Strings" },
  { id: "sakura", label: "Sakura Harp", subtitle: "Pentatonic Harp & Soft Wind Chimes" },
  { id: "rainy", label: "Rainy Greenhouse", subtitle: "Soft Rain & Slow Piano Pads" },
];

// Rich emotional jazz/Ghibli chord progressions (frequencies in Hz)
const MORNING_CHORDS = [
  { bass: 174.61, pad: [261.63, 329.63, 392.0, 440.0], melody: [523.25, 659.25, 587.33, 440.0] }, // Fmaj9
  { bass: 164.81, pad: [246.94, 293.66, 392.0, 493.88], melody: [587.33, 493.88, 392.0, 440.0] }, // Em7
  { bass: 146.83, pad: [261.63, 329.63, 349.23, 440.0], melody: [523.25, 440.0, 392.0, 329.63] }, // Dm9
  { bass: 130.81, pad: [246.94, 293.66, 329.63, 392.0], melody: [392.0, 440.0, 523.25, 587.33] }, // Cmaj9
  { bass: 116.54, pad: [220.0, 293.66, 349.23, 440.0], melody: [523.25, 440.0, 349.23, 392.0] },  // Bbmaj7
  { bass: 110.0, pad: [220.0, 261.63, 329.63, 392.0], melody: [493.88, 440.0, 392.0, 329.63] },   // Am7
];

const SAKURA_ARP_CHORDS = [
  [293.66, 369.99, 440.0, 554.37, 587.33, 739.99, 880.0], // Dmaj9 pentatonic
  [246.94, 329.63, 369.99, 440.0, 493.88, 659.25, 739.99], // Bm11
  [196.0, 293.66, 369.99, 440.0, 493.88, 587.33, 739.99],  // Gmaj9
  [220.0, 293.66, 329.63, 440.0, 493.88, 659.25, 739.99],  // A13sus4
];

function createHallImpulse(ctx, seconds = 3.2, decay = 2.6) {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      // Warm diffused stereo hall tail
      data[i] = (Math.random() * 2 - 1) * env * 0.55;
    }
  }
  return impulse;
}

class SanctuaryMusicEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.dryBus = null;
    this.reverbBus = null;
    this.rainAudio = null;
    this.rainSource = null;
    this.rainGain = null;
    this.playing = false;
    this.trackId = "morning";
    this.volume = 0.55;
    this.stepTimer = null;
    this.chordIndex = 0;
    this.subStep = 0;
  }

  _ensureContext() {
    if (!this.ctx || this.ctx.state === "closed") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Master warm low-pass filter to keep everything silky & non-fatiguing
      const warmthFilter = this.ctx.createBiquadFilter();
      warmthFilter.type = "lowpass";
      warmthFilter.frequency.value = 3400;
      warmthFilter.connect(this.masterGain);

      this.dryBus = this.ctx.createGain();
      this.dryBus.gain.value = 0.65;
      this.dryBus.connect(warmthFilter);

      const convolver = this.ctx.createConvolver();
      convolver.buffer = createHallImpulse(this.ctx, 3.0, 2.5);
      this.reverbBus = this.ctx.createGain();
      this.reverbBus.gain.value = 0.52;
      this.reverbBus.connect(convolver);
      convolver.connect(warmthFilter);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  _playFeltPianoNote(freq, startOffset = 0, duration = 2.8, velocity = 0.14) {
    if (!this.ctx || !this.playing) return;
    const now = this.ctx.currentTime + startOffset;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const noteFilter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    // Fundamental + warm soft octave-harmonic blend
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2.0, now);
    osc2.detune.setValueAtTime(2.5, now);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.16, now);

    noteFilter.type = "lowpass";
    noteFilter.frequency.setValueAtTime(Math.min(2600, freq * 4.2), now);
    noteFilter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), now + duration * 0.75);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(velocity, now + 0.045);
    env.gain.exponentialRampToValueAtTime(velocity * 0.42, now + duration * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(noteFilter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(noteFilter);
    noteFilter.connect(env);

    env.connect(this.dryBus);
    env.connect(this.reverbBus);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.1);
    osc2.stop(now + duration + 0.1);
  }

  _playWarmPadChord(freqs, duration = 5.4, level = 0.042) {
    if (!this.ctx || !this.playing) return;
    const now = this.ctx.currentTime;

    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 4.5, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(level, now + 1.6);
      env.gain.setValueAtTime(level * 0.85, now + duration - 1.6);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(env);
      env.connect(this.reverbBus);
      env.connect(this.dryBus);

      osc.start(now);
      osc.stop(now + duration + 0.15);
    });
  }

  _playHarpPluck(freq, startOffset = 0, velocity = 0.11) {
    if (!this.ctx || !this.playing) return;
    const now = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(velocity, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

    osc.connect(env);
    env.connect(this.dryBus);
    env.connect(this.reverbBus);
    osc.start(now);
    osc.stop(now + 2.0);
  }

  _syncRainLayer() {
    const shouldPlayRain = this.playing && this.trackId === "rainy";
    if (shouldPlayRain) {
      if (!this.rainAudio) {
        this.rainAudio = new Audio("/sounds/rain_ambient.mp3");
        this.rainAudio.loop = true;
        this.rainAudio.crossOrigin = "anonymous";
      }
      this.rainAudio.volume = Math.min(0.45, this.volume * 0.55);
      this.rainAudio.play().catch(() => {});
    } else if (this.rainAudio) {
      this.rainAudio.pause();
    }
  }

  _scheduleNextPhrase() {
    if (!this.playing) return;

    if (this.trackId === "morning" || this.trackId === "rainy") {
      const chord = MORNING_CHORDS[this.chordIndex % MORNING_CHORDS.length];
      const padLevel = this.trackId === "rainy" ? 0.035 : 0.045;
      const pianoVel = this.trackId === "rainy" ? 0.095 : 0.125;

      // Lush warm string pad + soft bass root
      this._playWarmPadChord(chord.pad, 5.2, padLevel);
      this._playFeltPianoNote(chord.bass, 0.0, 4.2, pianoVel * 0.9);

      // Gentle rolled left-hand chord notes
      chord.pad.slice(0, 3).forEach((note, i) => {
        this._playFeltPianoNote(note, 0.14 + i * 0.16, 3.2, pianoVel * 0.72);
      });

      // Expressive sparse Ghibli melody phrases
      const melNotes = chord.melody;
      this._playFeltPianoNote(melNotes[0], 1.15, 2.4, pianoVel);
      if (this.chordIndex % 2 === 0) {
        this._playFeltPianoNote(melNotes[1], 2.15, 2.2, pianoVel * 0.88);
        this._playFeltPianoNote(melNotes[2], 3.35, 2.6, pianoVel * 0.82);
      } else {
        this._playFeltPianoNote(melNotes[2], 2.45, 2.5, pianoVel * 0.85);
        this._playFeltPianoNote(melNotes[3], 3.7, 2.4, pianoVel * 0.75);
      }

      this.chordIndex = (this.chordIndex + 1) % MORNING_CHORDS.length;
      this.stepTimer = setTimeout(() => this._scheduleNextPhrase(), 4800);
    } else if (this.trackId === "sakura") {
      const arp = SAKURA_ARP_CHORDS[this.chordIndex % SAKURA_ARP_CHORDS.length];
      this._playWarmPadChord([arp[0], arp[2], arp[3]], 4.6, 0.036);

      // Flowing ascending & descending pentatonic harp cascade
      const pattern = [0, 1, 2, 4, 3, 5, 6, 4];
      pattern.forEach((idx, step) => {
        this._playHarpPluck(arp[idx], step * 0.48, 0.095 - (step % 3) * 0.012);
      });

      this.chordIndex = (this.chordIndex + 1) % SAKURA_ARP_CHORDS.length;
      this.stepTimer = setTimeout(() => this._scheduleNextPhrase(), 4200);
    }
  }

  start(trackId = this.trackId) {
    this.trackId = trackId;
    this._ensureContext();
    if (this.playing) {
      this._syncRainLayer();
      return;
    }
    this.playing = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.volume, now, 0.35);
    this._syncRainLayer();
    this._scheduleNextPhrase();
  }

  resumeIfNeeded() {
    if (!this.playing) return;
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this._syncRainLayer();
  }

  stop() {
    this.playing = false;
    if (this.stepTimer) {
      clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
    if (this.rainAudio) {
      this.rainAudio.pause();
    }
  }

  setTrack(trackId) {
    this.trackId = trackId;
    this.chordIndex = 0;
    if (this.playing) {
      if (this.stepTimer) {
        clearTimeout(this.stepTimer);
        this.stepTimer = null;
      }
      this._syncRainLayer();
      this._scheduleNextPhrase();
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0.05, Math.min(1, vol));
    if (this.ctx && this.masterGain && this.playing) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.1);
    }
    if (this.rainAudio && this.playing && this.trackId === "rainy") {
      this.rainAudio.volume = Math.min(0.45, this.volume * 0.55);
    }
  }

  dispose() {
    this.stop();
    if (this.rainAudio) {
      this.rainAudio.pause();
      this.rainAudio = null;
    }
    if (this.ctx && this.ctx.state !== "closed") {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const sanctuaryMusic = new SanctuaryMusicEngine();
