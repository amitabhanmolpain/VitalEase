/**
 * Calm Web Audio engine + file player for the Magical Radio.
 * Handles:
 *  - 2s fade-in / 2s fade-out for library tracks (MP3/WAV with automatic pentatonic pad fallback)
 *  - Tempo-free ~20s chord-shifting pentatonic ambient pad synthesis
 *  - Separate continuous ambient-layer synthesizer (none | rain | fire | wind)
 *  - Smooth 2s fade utility for preserved YouTube radio tracks
 */

const CHORD_PROFILES = {
  moonlight: [
    [130.81, 196.0, 293.66, 392.0],
    [146.83, 220.0, 329.63, 440.0],
    [164.81, 246.94, 392.0, 493.88],
    [110.0, 164.81, 261.63, 329.63],
  ],
  courtyard: [
    [174.61, 220.0, 261.63, 329.63],
    [146.83, 220.0, 293.66, 392.0],
    [130.81, 196.0, 261.63, 329.63],
    [164.81, 246.94, 293.66, 392.0],
  ],
  bansuri: [
    [146.83, 220.0, 293.66, 440.0],
    [164.81, 220.0, 329.63, 440.0],
    [130.81, 196.0, 293.66, 392.0],
    [146.83, 220.0, 329.63, 523.25],
  ],
  desert: [
    [146.83, 220.0, 277.18, 329.63],
    [130.81, 196.0, 261.63, 349.23],
    [110.0, 164.81, 220.0, 329.63],
    [146.83, 220.0, 293.66, 440.0],
  ],
  hearth: [
    [110.0, 164.81, 220.0, 261.63],
    [98.0, 146.83, 196.0, 293.66],
    [130.81, 196.0, 261.63, 329.63],
    [110.0, 164.81, 246.94, 329.63],
  ],
  monsoon: [
    [130.81, 164.81, 246.94, 293.66],
    [146.83, 196.0, 261.63, 329.63],
    [164.81, 220.0, 293.66, 392.0],
    [130.81, 196.0, 246.94, 392.0],
  ],
  dawn: [
    [164.81, 246.94, 329.63, 440.0],
    [174.61, 261.63, 349.23, 440.0],
    [196.0, 293.66, 392.0, 493.88],
    [146.83, 220.0, 293.66, 440.0],
  ],
  temple: [
    [136.1, 204.15, 272.2, 408.3],
    [146.83, 220.0, 293.66, 440.0],
    [164.81, 246.94, 329.63, 493.88],
    [136.1, 204.15, 329.63, 408.3],
  ],
};

function createFilteredNoiseBuffer(ctx, seconds = 3) {
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    // Soft Brownian-pink warmth
    lastOut = (lastOut + 0.03 * white) / 1.03;
    data[i] = lastOut * 3.2;
  }
  return buffer;
}

export class MagicalRadioAudioEngine {
  constructor() {
    this.ctx = null;
    this.musicMasterGain = null;
    this.ambientMasterGain = null;
    this.padTimer = null;
    this.padNodes = [];
    this.ambientNodes = [];
    this.currentAmbientMode = 'none';
    this.htmlAudioEl = null;
    this.htmlMediaSource = null;
    this.musicVolume = 0.45;
    this.ambientVolume = 0.35;
    this.isMusicPlaying = false;
    this.playToken = 0;
  }

  _ensureContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.musicMasterGain = this.ctx.createGain();
      this.musicMasterGain.gain.value = 0;
      this.musicMasterGain.connect(this.ctx.destination);

      this.ambientMasterGain = this.ctx.createGain();
      this.ambientMasterGain.gain.value = 0;
      this.ambientMasterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _stopPadNodesImmediate() {
    if (this.padTimer) {
      clearInterval(this.padTimer);
      this.padTimer = null;
    }
    this.padNodes.forEach((node) => {
      try { node.stop?.(); } catch {}
      try { node.disconnect?.(); } catch {}
    });
    this.padNodes = [];
  }

  _stopHtmlAudioImmediate() {
    if (this.htmlAudioEl) {
      try {
        this.htmlAudioEl.pause();
        this.htmlAudioEl.src = '';
      } catch {}
      this.htmlAudioEl = null;
    }
  }

  /**
   * Plays a library track by trying its file URL first (with 2s fade-in) and cleanly switching
   * to a warm tempo-free pentatonic synth pad if no local file is seeded yet.
   */
  async playTrack(track, volume = this.musicVolume) {
    const token = ++this.playToken;
    this.musicVolume = Math.min(1, Math.max(0, volume));

    if (this.isMusicPlaying) {
      await this.stopMusic(2000);
      if (token !== this.playToken) return;
    }

    const ctx = this._ensureContext();
    if (!ctx) return;

    this._stopPadNodesImmediate();
    this._stopHtmlAudioImmediate();

    this.isMusicPlaying = true;
    const now = ctx.currentTime;
    this.musicMasterGain.gain.cancelScheduledValues(now);
    this.musicMasterGain.gain.setValueAtTime(0.0001, now);
    this.musicMasterGain.gain.linearRampToValueAtTime(Math.max(0.001, this.musicVolume), now + 2.0);

    // Check if an audio file URL exists cleanly; fall back seamlessly to pentatonic synth if missing
    if (track?.file) {
      try {
        const probe = await fetch(track.file, { method: 'HEAD' });
        const contentType = probe.headers?.get('content-type') || '';
        const isAudio = probe.ok && !contentType.includes('text/html');
        if (token !== this.playToken) return;

        if (isAudio) {
          const audio = new Audio(track.file);
          audio.loop = true;
          audio.crossOrigin = 'anonymous';
          this.htmlAudioEl = audio;
          const srcNode = ctx.createMediaElementSource(audio);
          srcNode.connect(this.musicMasterGain);
          this.htmlMediaSource = srcNode;
          await audio.play();
          return;
        }
      } catch {
        if (token !== this.playToken) return;
      }
    }

    this._startProceduralPad(track?.chordProfile || 'moonlight');
  }

  _startProceduralPad(profileName = 'moonlight') {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const chords = CHORD_PROFILES[profileName] || CHORD_PROFILES.moonlight;
    let chordIdx = 0;

    // Warm low-pass filter + gentle stereo echo for calming palace ambience
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 640;
    lpf.Q.value = 0.7;

    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.36;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.32;
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.28;

    lpf.connect(this.musicMasterGain);
    lpf.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wetGain);
    wetGain.connect(this.musicMasterGain);

    this.padNodes.push(lpf, delay, feedback, wetGain);

    const triggerChord = (freqs) => {
      const t = ctx.currentTime;
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, t);
        // Subtle serene detune
        osc.detune.setValueAtTime(idx % 2 === 0 ? -4 : 4, t);

        const peak = 0.14 / freqs.length;
        noteGain.gain.setValueAtTime(0.0001, t);
        noteGain.gain.linearRampToValueAtTime(peak, t + 3.5);
        noteGain.gain.setValueAtTime(peak, t + 16.5);
        noteGain.gain.linearRampToValueAtTime(0.0001, t + 21.5);

        osc.connect(noteGain);
        noteGain.connect(lpf);
        osc.start(t);
        osc.stop(t + 22.0);
        this.padNodes.push(osc, noteGain);
      });
    };

    triggerChord(chords[chordIdx]);
    this.padTimer = setInterval(() => {
      chordIdx = (chordIdx + 1) % chords.length;
      triggerChord(chords[chordIdx]);
    }, 20000);
  }

  setMusicVolume(volume) {
    this.musicVolume = Math.min(1, Math.max(0, volume));
    if (this.ctx && this.musicMasterGain && this.isMusicPlaying) {
      this.musicMasterGain.gain.setTargetAtTime(Math.max(0.0001, this.musicVolume), this.ctx.currentTime, 0.08);
    }
  }

  stopMusic(fadeMs = 2000) {
    this.isMusicPlaying = false;
    if (!this.ctx || !this.musicMasterGain) {
      this._stopPadNodesImmediate();
      this._stopHtmlAudioImmediate();
      return Promise.resolve();
    }

    const now = this.ctx.currentTime;
    const dur = Math.max(0.05, fadeMs / 1000);
    this.musicMasterGain.gain.cancelScheduledValues(now);
    this.musicMasterGain.gain.setValueAtTime(this.musicMasterGain.gain.value || 0.0001, now);
    this.musicMasterGain.gain.linearRampToValueAtTime(0.0001, now + dur);

    return new Promise((resolve) => {
      setTimeout(() => {
        if (!this.isMusicPlaying) {
          this._stopPadNodesImmediate();
          this._stopHtmlAudioImmediate();
        }
        resolve();
      }, fadeMs);
    });
  }

  _stopAmbientNodesImmediate() {
    this.ambientNodes.forEach((node) => {
      try { node.stop?.(); } catch {}
      try { node.disconnect?.(); } catch {}
    });
    this.ambientNodes = [];
  }

  setAmbient(mode = 'none', volume = this.ambientVolume) {
    this.ambientVolume = Math.min(1, Math.max(0, volume));
    const ctx = this._ensureContext();
    if (!ctx) return;

    if (mode === this.currentAmbientMode && mode !== 'none') {
      this.ambientMasterGain.gain.setTargetAtTime(Math.max(0.0001, this.ambientVolume), ctx.currentTime, 0.1);
      return;
    }

    this.currentAmbientMode = mode;
    const now = ctx.currentTime;

    if (mode === 'none') {
      this.ambientMasterGain.gain.cancelScheduledValues(now);
      this.ambientMasterGain.gain.setValueAtTime(this.ambientMasterGain.gain.value || 0.0001, now);
      this.ambientMasterGain.gain.linearRampToValueAtTime(0.0001, now + 2.0);
      setTimeout(() => {
        if (this.currentAmbientMode === 'none') {
          this._stopAmbientNodesImmediate();
        }
      }, 2050);
      return;
    }

    this._stopAmbientNodesImmediate();
    const noiseBuf = createFilteredNoiseBuffer(ctx, 4);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();

    if (mode === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1350;
      filter.Q.value = 0.55;
      src.connect(filter);
      filter.connect(this.ambientMasterGain);
      src.start(now);
      this.ambientNodes.push(src, filter);
    } else if (mode === 'wind') {
      filter.type = 'lowpass';
      filter.frequency.value = 380;
      filter.Q.value = 1.6;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 160;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      src.connect(filter);
      filter.connect(this.ambientMasterGain);
      src.start(now);
      lfo.start(now);
      this.ambientNodes.push(src, filter, lfo, lfoGain);
    } else if (mode === 'fire') {
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      filter.Q.value = 0.9;
      src.connect(filter);
      filter.connect(this.ambientMasterGain);
      src.start(now);

      // Add gentle crackle texture
      const crackleBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const cData = crackleBuf.getChannelData(0);
      for (let i = 0; i < cData.length; i++) {
        cData[i] = Math.random() < 0.0022 ? (Math.random() * 0.45 - 0.15) : 0;
      }
      const crackleSrc = ctx.createBufferSource();
      crackleSrc.buffer = crackleBuf;
      crackleSrc.loop = true;
      const crackleHp = ctx.createBiquadFilter();
      crackleHp.type = 'highpass';
      crackleHp.frequency.value = 1600;
      crackleSrc.connect(crackleHp);
      crackleHp.connect(this.ambientMasterGain);
      crackleSrc.start(now);
      this.ambientNodes.push(src, filter, crackleSrc, crackleHp);
    }

    this.ambientMasterGain.gain.cancelScheduledValues(now);
    this.ambientMasterGain.gain.setValueAtTime(0.0001, now);
    this.ambientMasterGain.gain.linearRampToValueAtTime(Math.max(0.001, this.ambientVolume * 0.65), now + 2.0);
  }

  setAmbientVolume(volume) {
    this.ambientVolume = Math.min(1, Math.max(0, volume));
    if (this.ctx && this.ambientMasterGain && this.currentAmbientMode !== 'none') {
      this.ambientMasterGain.gain.setTargetAtTime(Math.max(0.0001, this.ambientVolume * 0.65), this.ctx.currentTime, 0.08);
    }
  }

  dispose() {
    this.playToken++;
    this.isMusicPlaying = false;
    this.currentAmbientMode = 'none';
    this._stopPadNodesImmediate();
    this._stopHtmlAudioImmediate();
    this._stopAmbientNodesImmediate();
    try { this.ctx?.close(); } catch {}
    this.ctx = null;
  }
}

/**
 * Smooth 2-second volume ramp for YouTube IFrame Player instances.
 */
export function rampYouTubeVolume(player, fromVol, toVol, durationMs = 2000, onComplete = null) {
  if (!player || typeof player.setVolume !== 'function') {
    if (onComplete) onComplete();
    return () => {};
  }
  const steps = 20;
  const intervalMs = Math.max(25, Math.floor(durationMs / steps));
  let step = 0;
  try { player.setVolume(fromVol); } catch {}
  const timer = setInterval(() => {
    step++;
    const progress = Math.min(1, step / steps);
    const val = Math.round(fromVol + (toVol - fromVol) * progress);
    try { player.setVolume(val); } catch {}
    if (step >= steps) {
      clearInterval(timer);
      if (onComplete) onComplete();
    }
  }, intervalMs);

  return () => clearInterval(timer);
}
