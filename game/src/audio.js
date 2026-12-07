// Sound, synthesised with the Web Audio API so the game ships no audio files: a looping crowd bed that swells with
// excitement, kicks, tackles, the whistle, the post's ping, a goal horn and a roar.

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.crowdGain = null;
    this.crowdFilter = null;
  }

  // Browsers only start audio after a gesture, so main.js calls this from the first key or click.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.7;
    this.master.connect(this.ctx.destination);
    this.noise = this.makeNoise();
    this.startCrowd();
  }

  makeNoise() {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.96 + (Math.random() * 2 - 1) * 0.3; // slightly brown noise
      data[i] = last;
    }
    return buf;
  }

  startCrowd() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    this.crowdFilter = this.ctx.createBiquadFilter();
    this.crowdFilter.type = 'bandpass';
    this.crowdFilter.frequency.value = 520;
    this.crowdFilter.Q.value = 0.5;
    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.value = 0.05;
    src.connect(this.crowdFilter).connect(this.crowdGain).connect(this.master);
    src.start();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.7;
    return this.muted;
  }

  // Crowd loudness follows excitement (0..1) and the lingering cheer after a goal.
  setCrowd(excitement, cheer) {
    if (!this.ctx || !this.crowdGain) return;
    const t = this.ctx.currentTime;
    this.crowdGain.gain.setTargetAtTime(0.04 + excitement * 0.16 + cheer * 0.22, t, 0.15);
    this.crowdFilter.frequency.setTargetAtTime(430 + excitement * 650 + cheer * 500, t, 0.2);
  }

  burst(duration, freq, q, gain, type = 'bandpass') {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random());
    src.stop(t + duration + 0.05);
  }

  tone(freq, endFreq, duration, gain, type = 'sine', delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + duration + 0.05);
  }

  whistle(long) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const dur = long ? 1.0 : 0.35;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = 2900;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 38;
    const lg = this.ctx.createGain();
    lg.gain.value = 90;
    lfo.connect(lg).connect(o.frequency);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
    g.gain.setValueAtTime(0.22, t + dur - 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    lfo.start(t);
    o.stop(t + dur + 0.05);
    lfo.stop(t + dur + 0.05);
  }

  horn() {
    this.tone(196, 190, 1.1, 0.16, 'sawtooth');
    this.tone(247, 240, 1.1, 0.12, 'sawtooth');
    this.tone(294, 288, 1.1, 0.1, 'sawtooth');
  }

  // React to the events of one simulation step.
  handle(events) {
    if (!this.ctx) return;
    for (const e of events) {
      if (e.type === 'pass' || e.type === 'lob') {
        this.burst(0.07, 900, 0.8, 0.5, 'highpass');
        this.tone(150, 70, 0.1, 0.35);
      } else if (e.type === 'shot') {
        this.burst(0.11, 700, 0.7, 0.9, 'highpass');
        this.tone(120 + e.power * 40, 45, 0.18, 0.55 + e.power * 0.3);
      } else if (e.type === 'tackle' || e.type === 'lunge') this.burst(0.14, 300, 0.9, 0.5);
      else if (e.type === 'block') this.tone(200, 90, 0.1, 0.35);
      else if (e.type === 'save') {
        this.burst(0.12, 500, 0.8, 0.7);
        this.tone(180, 60, 0.15, 0.4);
      } else if (e.type === 'post') {
        this.tone(1180, 1100, 0.5, 0.28, 'triangle');
        this.tone(2360, 2200, 0.35, 0.1, 'sine');
      } else if (e.type === 'whistle') this.whistle(!!e.long);
      else if (e.type === 'goal') {
        this.horn();
        this.burst(2.2, 900, 0.4, 0.9);
      } else if (e.type === 'fulltime') {
        this.whistle(true);
        this.whistle(true);
      }
    }
  }
}
