// All sound in Prism Panic is synthesised with WebAudio: no audio files, nothing to load.
// Catch blips climb in pitch with the combo, a wrong catch buzzes, and a soft two-voice
// loop plays under the game. Sound starts on the first user gesture, as browsers require.

const SCALE = [0, 3, 5, 7, 10]; // minor pentatonic steps for the music loop

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this._musicTimer = null;
    this._musicStep = 0;
  }

  /** Create the context on a user gesture; safe to call again. */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _tone(freq, { type = 'square', dur = 0.09, vol = 0.2, slide = 0, dest = null, when = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(dest ?? this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** A catch: pitch climbs a pentatonic ladder as the combo grows. */
  catch(combo) {
    const step = Math.min(combo, 24);
    const octave = Math.floor(step / SCALE.length);
    const note = SCALE[step % SCALE.length];
    const freq = 330 * Math.pow(2, (note + octave * 12) / 12);
    this._tone(freq, { type: 'square', dur: 0.08, vol: 0.16 });
    this._tone(freq * 2, { type: 'sine', dur: 0.12, vol: 0.1 });
  }

  star() {
    [660, 880, 1320].forEach((freq, i) => this._tone(freq, { type: 'triangle', dur: 0.12, vol: 0.16, when: i * 0.05 }));
  }

  wrong() {
    this._tone(140, { type: 'sawtooth', dur: 0.22, vol: 0.22, slide: -70 });
    this._tone(92, { type: 'sawtooth', dur: 0.26, vol: 0.16, slide: -40 });
  }

  miss() {
    this._tone(220, { type: 'sine', dur: 0.1, vol: 0.08, slide: -90 });
  }

  wave() {
    [392, 523, 659, 784].forEach((freq, i) => this._tone(freq, { type: 'triangle', dur: 0.14, vol: 0.15, when: i * 0.07 }));
  }

  start() {
    [523, 659, 784].forEach((freq, i) => this._tone(freq, { type: 'square', dur: 0.1, vol: 0.12, when: i * 0.06 }));
  }

  over() {
    [392, 330, 262, 196].forEach((freq, i) => this._tone(freq, { type: 'triangle', dur: 0.24, vol: 0.18, when: i * 0.16 }));
  }

  startMusic() {
    if (!this.ctx || this._musicTimer) return;
    this._musicStep = 0;
    this._musicTimer = window.setInterval(() => this._musicTick(), 168);
  }

  stopMusic() {
    if (this._musicTimer) window.clearInterval(this._musicTimer);
    this._musicTimer = null;
  }

  _musicTick() {
    if (!this.ctx || this.muted) return;
    const step = this._musicStep++;
    const bar = Math.floor(step / 8) % 4;
    const roots = [110, 87.3, 130.8, 98]; // A, F, C, G
    if (step % 2 === 0) this._tone(roots[bar], { type: 'triangle', dur: 0.3, vol: 0.5, dest: this.musicGain });
    if (step % 4 === 2) {
      const note = SCALE[(step * 7 + bar * 2) % SCALE.length];
      this._tone(roots[bar] * 4 * Math.pow(2, note / 12), { type: 'sine', dur: 0.22, vol: 0.24, dest: this.musicGain });
    }
  }
}
