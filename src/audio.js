/* Fuzz Jam · scores, synthesis and live WAV recording. No samples or network calls. */
(() => {
  'use strict';
  const presets = [
    { name: '泡泡放克', bpm: 108 },
    { name: '月亮苏打', bpm: 86 },
    { name: '果冻派对', bpm: 126 }
  ];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const TAU = 2 * Math.PI;
  const swing = [.115, .245, .032];
  // Each voicing starts with the bass root. Eight entries per progression, one per half-bar.
  const chords = [
    [
      [41, 52, 57, 60, 67], [41, 52, 57, 60, 67],
      [40, 55, 59, 62, 67], [45, 55, 61, 64, 69],
      [38, 53, 57, 60, 64], [43, 53, 59, 64, 69],
      [36, 52, 55, 59, 62], [36, 52, 57, 62, 67]
    ],
    [
      [37, 53, 56, 60, 63], [37, 53, 56, 60, 63],
      [36, 51, 55, 58, 62], [41, 51, 55, 56, 60],
      [34, 53, 56, 60, 61], [39, 53, 55, 60, 61],
      [32, 51, 55, 60, 63], [39, 49, 55, 58, 65]
    ],
    [
      [35, 54, 57, 62, 66], [35, 54, 57, 62, 66],
      [43, 55, 59, 62, 66], [43, 55, 59, 62, 66],
      [38, 54, 57, 62, 64], [38, 54, 57, 62, 64],
      [33, 52, 57, 59, 64], [33, 52, 55, 61, 64]
    ]
  ];
  function buildScore(p) {
    const score = Array.from({length: 64}, () => []);
    function put(step, i, note, len, vel, vowel = 'o') {
      score[step].push({step, i, note, len, vel, vowel, p, chord: chords[p][step >> 3]});
    }
    function bar(n, kick, snare, hat, open, ghost, bass, lead, keys, bell) {
      const s = n * 16;
      for (const j of kick) put(s + j, 0, 'kick', 1.6, j % 4 ? .82 : 1, 'o');
      for (const j of snare) put(s + j, 0, 'snare', 1.4, .92, 'a');
      for (const j of ghost) put(s + j, 0, 'rim', .56, .43, 'e');
      for (const j of open) put(s + j, 0, 'open', 1.65, .68, 'u');
      for (const j of hat) put(s + j, 0, 'hat', .54, j % 2 ? .27 : j % 4 ? .55 : .41, 'i');
      for (const [j, note, len, vel = .92] of bass) put(s + j, 1, note, len, vel, 'u');
      for (const [j, note, len, vowel, vel = .92] of lead) put(s + j, 2, note, len, vel, vowel);
      for (const [j, len, vel = .85] of keys) put(s + j, 3, 0, len, vel, 'a');
      for (const [j, note, vel = .82] of bell) put(s + j, 4, note, 2.5, vel, 'i');
    }
    if (p === 0) {
      // A syncopated, swung hook with electric piano answers.
      bar(0, [0, 3, 6, 8, 11], [4, 12], [0, 2, 4, 6, 7, 8, 10, 12, 15], [14], [9],
        [[0,41,2.5],[3,53,.84,.72],[6,48,1.35],[8,41,2.1],[11,45,1.25],[14,48,1],[15,41,.69,.61]],
        [[0,69,2.2,'a'],[3,72,.91,'i'],[4,69,1.45,'a'],[6,67,3.8,'o'],[12,64,1.6,'u',.75],[14,67,1.4,'e']],
        [[0,2.3],[6,1.25],[10,1.4,.75],[13,1.6]], [[2,76,.48],[10,84],[11,81,.65],[15,76,.6]]);
      bar(1, [0, 6, 8, 10, 15], [4, 12], [0, 2, 4, 5, 8, 10, 12, 14, 15], [6], [3, 13],
        [[0,40,3.2],[5,47,.83,.65],[6,52,1.3],[8,45,1.45],[10,40,1.6],[13,45,1.2],[15,37,.83,.7]],
        [[0,71,2,'a'],[3,67,1,'i'],[4,64,2.7,'o'],[8,61,1.45,'u',.8],[10,64,3.1,'a']],
        [[0,2.6],[5,1.45,.73],[8,2.4],[12,1.7]], [[6,83],[7,79,.66],[13,76],[14,81],[15,85,.6]]);
      bar(2, [0, 3, 6, 8, 11, 14], [4, 12], [0, 2, 4, 6, 7, 8, 12, 14], [10], [5, 15],
        [[0,38,2.3],[3,50,.77],[6,45,1.31],[8,43,2.3],[11,50,1.35],[14,47,1.5]],
        [[0,65,2.2,'a'],[3,69,.94,'e'],[4,72,2.43,'i'],[7,69,.81,'a',.7],[8,67,2,'o'],[11,71,.97,'a'],[12,69,1.64,'o'],[14,67,1.47,'u']],
        [[0,2.3],[6,1.3],[8,2.2],[13,1.6]], [[2,81,.6],[5,76,.7],[10,79],[15,74,.64]]);
      bar(3, [0, 6, 8, 11, 14], [4, 12], [0, 2, 4, 6, 8, 10, 12, 13, 14, 15], [7], [3, 9, 15],
        [[0,36,4.1],[6,43,1.35],[8,48,2.25],[11,43,.83],[13,40,.73],[14,43,.83,.7],[15,40,.77,.8]],
        [[0,64,4.25,'a'],[6,62,1.4,'e'],[8,60,4.8,'o'],[14,64,.92,'u',.7],[15,67,.88,'e',.76]],
        [[0,3.2],[5,1.33,.71],[8,3.25],[14,1.2,.7]], [[4,79],[5,76,.56],[10,74,.6],[12,76],[13,79],[14,84,.68]]);
    } else if (p === 1) {
      // A laid-back 16th-note shuffle, with space for the music box at the end of each phrase.
      bar(0, [0, 7, 10], [4, 12], [0, 2, 4, 6, 8, 9, 10, 12, 14], [], [3, 15],
        [[0,37,5.2],[7,44,2.4],[10,49,3.8],[15,37,.71,.6]],
        [[0,65,4.68,'u'],[6,68,1.32,'o',.77],[8,72,4.35,'a']],
        [[0,6.2],[7,5.25,.67],[14,1.3,.45]], [[3,75,.47],[11,80,.62],[13,77],[15,75,.68]]);
      bar(1, [0, 6, 8, 13], [4, 12], [0, 2, 4, 6, 9, 10, 12, 14, 15], [8], [11],
        [[0,36,4.85],[6,43,1.47],[8,41,4.63],[13,36,1.45]],
        [[0,70,3.5,'o'],[4,67,2.6,'u',.75],[7,65,.9,'e',.58],[8,63,4.9,'o']],
        [[0,5.5],[6,1.3,.54],[8,6]], [[2,79,.58],[5,74,.49],[11,72,.46],[13,75],[14,79,.73],[15,80,.53]]);
      bar(2, [0, 7, 10], [4, 12], [0, 2, 4, 5, 6, 8, 10, 12, 13], [14], [3],
        [[0,34,5.5],[7,41,1.44],[10,39,4.6],[15,36,.76,.6]],
        [[0,61,3.45,'u'],[4,65,1.5,'o',.72],[6,68,1.48,'e',.76],[8,67,5.45,'a']],
        [[0,5.35],[6,1.36,.56],[8,5.32],[14,1.3,.45]], [[3,72,.57],[10,73,.63],[12,72],[14,70,.73]]);
      bar(3, [0, 6, 8, 14], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14, 15], [], [7, 9, 11],
        [[0,32,5.34],[6,39,1.4],[8,39,4.4],[14,46,1.16]],
        [[0,63,2.67,'o'],[3,60,4.5,'u'],[10,61,2.4,'o',.72],[13,63,2,'e',.8]],
        [[0,6.7],[8,4.54],[13,2.3,.6]], [[4,72],[6,75],[8,77],[9,79,.44],[12,70,.55],[15,75,.47]]);
    } else {
      // Straight dance beat. The bell plays the hook when the singer rests.
      const hats = [0, 3, 4, 7, 8, 11, 12, 15], open = [2, 6, 10, 14];
      const beat = [0, 4, 8, 12], clap = [4, 12];
      const stabs = [[2,1.45],[6,1.45],[10,1.43],[14,1.35]];
      const bass = r => [[0,r,1.5],[2,r+12,1.2,.76],[4,r,1.5],[7,r+7,.85,.74],[8,r,1.5],[10,r+12,1.23,.71],[12,r,1.37],[14,r+7,1.37]];
      bar(0, beat, clap, hats, open, [5],
        bass(35), [[0,66,1.5,'a'],[2,66,1.47,'a'],[5,69,1.55,'e'],[8,71,3.67,'o']],
        stabs, [[0,74,.72],[4,78],[7,81,.6],[10,83,.68],[12,81],[13,78,.65],[14,74],[15,71,.6]]);
      bar(1, beat, clap, hats, open, [1, 13],
        bass(43), [[0,67,1.57,'a'],[2,67,1.54,'a'],[5,71,1.58,'e'],[8,74,3.45,'i'],[14,71,1.38,'u',.74]],
        stabs, [[0,74,.72],[4,79],[7,83,.58],[10,86,.65],[12,83],[13,79,.66],[14,74],[15,71,.58]]);
      bar(2, beat, clap, hats, open, [5],
        bass(38), [[0,69,2.85,'o'],[4,66,1.43,'a'],[6,69,1.57,'a'],[9,74,2.6,'i'],[12,69,1.5,'e']],
        stabs, [[0,74],[3,78,.69],[5,81,.58],[8,86,.65],[10,81],[12,78,.64],[14,76],[15,74,.67]]);
      bar(3, [0,4,8,12,14], [4,12,15], [0,3,4,7,8,11,12,13,14,15], [2,6,10], [9],
        [[0,33,1.54],[2,45,1.27],[4,33,1.5],[7,40,.79],[8,33,2.57],[11,40,.82],[12,45,1.45],[14,37,1.5]],
        [[0,64,1.5,'o'],[2,64,1.51,'o'],[5,66,1.4,'a'],[8,64,3.38,'u'],[12,61,1.58,'e'],[14,64,1.47,'a']],
        [[2,1.45],[6,1.45],[10,1.5],[12,1.34],[14,1.25]], [[0,73],[3,76,.62],[5,81],[7,76,.57],[10,73],[12,76],[14,81,.63],[15,85,.53]]);
    }
    return score;
  }
  const scores = presets.map((_, p) => buildScore(p));

  // Fill a blank step with a playable note. The melody and bell use complementary
  // contours, snapped to the harmony under this step, including half-bar changes.
  const contours = [
    [69, 67, 64, 72, 69, 67, 64, 67, 71, 69, 67, 72, 64, 65, 67, 69],
    [65, 67, 68, 70, 72, 70, 68, 67, 65, 63, 65, 67, 70, 68, 67, 65],
    [66, 69, 66, 71, 69, 66, 69, 71, 74, 71, 69, 66, 69, 74, 71, 69]
  ];
  const extraDrums = [
    'kick','hat','open','kick','snare','rim','hat','kick',
    'kick','rim','open','kick','snare','hat','kick','rim'
  ];
  function fillStep(p, i, step) {
    const chord = chords[p][step >> 3], j = step % 16, bar = step >> 4;
    const down = j % 4 === 0, off = j % 2 === 1;
    const e = {p, i, step, chord, vel: down ? .9 : off ? .68 : .8};
    if (!i) {
      const note = extraDrums[j];
      const [len, vel, vowel] = {
        kick:[1.6, .8, 'o'], snare:[1.4, .88, 'a'], rim:[.56, .58, 'e'],
        open:[1.65, .66, 'u'], hat:[.54, .46, 'i']
      }[note];
      return {...e, note, len, vel, vowel};
    }
    if (i === 1) {
      const note = chord[0] + [0, 0, 12, 7, 0, 12, 7, 0][j % 8];
      return {...e, note, len: off ? .82 : p === 1 ? 2.64 : 1.42, vowel:'u'};
    }
    if (i === 3) return {...e, note:0, len: p === 1 ? 2.8 : off ? 1.14 : 1.72, vowel:'a'};
    const bell = i === 4;
    const target = contours[p][(j + (bell ? 5 : 0) + bar * 2) % 16] + (bell ? 12 : 0);
    let note = target;
    for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) {
      if (chord.some(m => (target + d - m) % 12 === 0)) {
        note += d;
        break;
      }
    }
    if (bell) return {...e, note, len:2.5, vowel:'i'};
    return {...e, note, len:off ? .84 : p === 1 ? 2.42 : 1.52,
      vowel: ['a','u','o','e','i','a','e','o'][(j + p + bar) % 8]};
  }

  // Move the melody to another chord tone, invert keys, keep the bass on strong intervals.
  function shift(e, level, k) {
    if (!level) return 0;
    if (!e.i) return level * 3;
    if (Math.abs(level) === 2) return level * 6;
    if (e.i === 1) return level > 0 ? 7 : -5;
    if (e.i === 3) return (k < 2) === (level > 0) ? level * 12 : 0;
    for (const d of [3, 4, 5, 2, 7, 8, 9]) {
      if (e.chord.some(m => (m - e.note - d * level) % 12 === 0)) return d * level;
    }
    return level * 12;
  }

  function random(seed) {
    return () => {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0;
      return seed / 2147483648;
    };
  }

  // A swept membrane, a snare with staggered wires, and short metallic noise bursts.
  function drum(ctx, type, p) {
    const sr = 32000;
    const tMax = { kick: .56, snare: .32, rim: .135, open: .33, hat: .105 }[type];
    const b = ctx.createBuffer(1, Math.ceil(sr * tMax), sr);
    const out = b.getChannelData(0);
    const noise = random(203079 + p);
    let low = 0, mid = 0, prev = 0;
    for (let j = 0; j < out.length; j++) {
      const t = j / sr;
      const n = noise();
      low += .22 * (n - low);
      mid += .72 * (n - mid);
      const high = (n - prev) * .56;
      prev = n;
      let v;
      if (type === 'kick') {
        const f = [53, 46, 55][p];
        const angle = TAU * (t * f + 1.18 * (1 - Math.exp(-105 * t)) + 1.3 * (1 - Math.exp(-32 * t)));
        const body = Math.sin(angle) * Math.exp(-t * [12.4, 10.4, 9.7][p]);
        const snap = (.39 * high + .34 * Math.sin(angle * 3)) * Math.exp(-t * 310);
        v = Math.tanh(1.61 * body + snap) * .59;
      } else if (type === 'snare') {
        const body = Math.sin(TAU * (t * [179, 161, 202][p] + .65 * (1 - Math.exp(-135 * t)))) * Math.exp(-t * 32);
        const wires = .62 * Math.exp(-t * 21) + (t > .009 ? .25 * Math.exp(-86 * (t - .009)) : 0)
          + (t > .018 ? .5 * Math.exp(-27 * (t - .018)) : 0);
        v = .235 * body + (.78 * (mid - low) + .3 * high) * wires;
      } else if (type === 'rim') {
        v = (.43 * Math.sin(TAU * 512 * t) + .21 * Math.sin(TAU * 1198 * t) + .25 * high) * Math.exp(-68 * t);
      } else {
        const metal = Math.sin(TAU * 6420 * t + Math.sin(TAU * 3470 * t) * 2.1);
        v = (.215 * high + .047 * metal + .075 * (mid - low)) * Math.exp(-t * (type === 'open' ? 18 : 78));
      }
      out[j] = v * Math.min(1, j / 12, (out.length - j) / 60);
    }
    return b;
  }

  function gain(ctx, volume, to) {
    const n = ctx.createGain();
    n.gain.value = volume;
    if (to) n.connect(to);
    return n;
  }
  function pan(ctx, x, to) {
    if (!ctx.createStereoPanner) return to;
    const n = ctx.createStereoPanner();
    n.pan.value = x;
    n.connect(to);
    return n;
  }
  function room(ctx, to) {
    const node = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 1.52);
    const buffer = ctx.createBuffer(2, len, ctx.sampleRate);
    const rand = random(202603);
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      let prev = 0;
      for (let j = 0; j < len; j++) {
        const t = j / ctx.sampleRate;
        prev += .54 * (rand() - prev);
        if (t > .018) data[j] = prev * Math.exp(-4.2 * t) * Math.min(1, (t - .018) * 98);
      }
    }
    node.buffer = buffer;
    node.connect(to);
    return node;
  }

  const vowels = { a: [820, 1350], e: [560, 1950], i: [370, 2370], o: [540, 940], u: [330, 805] };
  function voiceWave(f, key) {
    const [f1, f2] = vowels[key];
    return Array.from({length: 11}, (_, j) => {
      const n = j + 1;
      const peak = (center, width) => Math.exp(-Math.pow((f * n - center) / width, 2));
      return (1.11 + 1.72 * peak(f1, 235) + 1.56 * peak(f2, 290) + .72 * peak(2830, 380)) / Math.pow(n, 1.44);
    });
  }

  // Isolated audio-thread capture, posted in small interleaved PCM blocks.
  const workletCode = `
    class LiveTake extends AudioWorkletProcessor {
      constructor() {
        super();
        this.port.onmessage = e => {
          if (e.data > 0) {
            this.id = e.data;
            this.block = new Int16Array(8192);
            this.index = 0;
          } else if (this.id) {
            this.send(true);
            this.id = 0;
          }
        };
      }
      send(last) {
        const data = last ? this.block.slice(0, this.index) : this.block;
        this.port.postMessage({id:this.id, data, last}, [data.buffer]);
        this.block = last ? null : new Int16Array(8192);
        this.index = 0;
      }
      process(inputs) {
        const channels = inputs[0];
        if (this.id && channels[0]) {
          const l = channels[0], r = channels[1] || l;
          for (let j = 0; j < l.length; j++) {
            this.block[this.index++] = Math.max(-32768, Math.min(32767, l[j] * 32767));
            this.block[this.index++] = Math.max(-32768, Math.min(32767, r[j] * 32767));
            if (this.index >= this.block.length) this.send(false);
          }
        }
        return true;
      }
    }
    registerProcessor('fuzz-live-take', LiveTake);
  `;

  function wavBlob(blocks, rate) {
    // Enforce the limit in sample frames as well as in the on-screen timer.
    let remaining = rate * 2 * 180;
    for(let j = 0; j < blocks.length; j++) {
      if (blocks[j].length >= remaining) {
        blocks[j] = blocks[j].subarray(0, remaining);
        blocks.length = j + 1;
        break;
      }
      remaining -= blocks[j].length;
    }
    const len = blocks.reduce((n, b) => n + b.byteLength, 0);
    const h = new DataView(new ArrayBuffer(44));
    function tag(at, text) {
      for (let j = 0; j < text.length; j++) h.setUint8(at + j, text.charCodeAt(j));
    }
    tag(0, 'RIFF'); h.setUint32(4, 36 + len, true);
    tag(8, 'WAVEfmt '); h.setUint32(16, 16, true);
    h.setUint16(20, 1, true); h.setUint16(22, 2, true);
    h.setUint32(24, rate, true); h.setUint32(28, rate * 4, true);
    h.setUint16(32, 4, true); h.setUint16(34, 16, true);
    tag(36, 'data'); h.setUint32(40, len, true);
    // A short boundary fade avoids clicks when ending a take in the middle of a note.
    const width = Math.min(Math.round(rate * .005), Math.floor(len / 8));
    for (let reverse = 0; reverse < 2; reverse++) {
      let frame = 0;
      for (let j = 0; j < blocks.length && frame < width; j++) {
        const b = blocks[reverse ? blocks.length - j - 1 : j];
        for (let k = 0; k < b.length && frame < width; k += 2, frame++) {
          const at = reverse ? b.length - k - 2 : k;
          b[at] *= frame / width;
          b[at + 1] *= frame / width;
        }
      }
    }
    return new Blob([h.buffer, ...blocks], {type: 'audio/wav'});
  }

  class FuzzAudio {
    constructor({onHit, onStep} = {}) {
      this.onHit = onHit || (() => {});
      this.onStep = onStep || (() => {});
      this.voices = [true, true, true, true, true];
      this.pitch = [0, 0, 0, 0, 0];
      this.arrangements = scores.map(score => score.map(events => events.slice()));
      this.barLoop = null;
      this.volume = .8;
      this.preset = 0;
      this.bpm = presets[0].bpm;
      this.step = 0;
      this.nextStep = 0;
      this.playing = false;
      this.playRequest = 0;
      this.queue = [];
      this.notes = new Set();
      this.waves = new Map();
      this.kits = new Map();
      this.takes = new Map();
      this.takeId = 0;
    }
    _init() {
      if (this.ctx) return;
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({latencyHint: 'interactive'});
      this.master = gain(c, this.volume, c.destination);
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -11;
      comp.knee.value = 10;
      comp.ratio.value = 4;
      comp.attack.value = .003;
      comp.release.value = .135;
      comp.connect(this.master);
      const mix = gain(c, 1.08, comp);
      const ambience = room(c, mix);
      const delay = this.echo = c.createDelay(1);
      delay.delayTime.value = 30 / this.bpm;
      const low = c.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 2400;
      delay.connect(low);
      low.connect(pan(c, -.36, mix));
      low.connect(gain(c, .26, delay));
      this.buses = [0,1,2,3,4].map(i => {
        const output = pan(c, [-.05, -.05, 0, -.24, .25][i], mix);
        const bus = gain(c, [.915, .93, 1, 1.055, 1.12][i], output);
        bus.connect(gain(c, [.072, .033, .195, .20, .24][i], ambience));
        if (i === 2 || i === 4) bus.connect(gain(c, i === 2 ? .087 : .15, delay));
        return bus;
      });
      this.recorderReady = this._setupCapture();
    }
    async _setupCapture() {
      const c = this.ctx;
      if (c.audioWorklet && window.AudioWorkletNode) {
        // A local single-file page has an opaque origin. Blob worklet URLs fail there in Chrome.
        const url = 'data:text/javascript;charset=utf-8,' + encodeURIComponent(workletCode);
        try {
          await c.audioWorklet.addModule(url);
          const node = new AudioWorkletNode(c, 'fuzz-live-take', {numberOfInputs:1, numberOfOutputs:1, outputChannelCount:[2]});
          this.master.connect(node);
          node.connect(c.destination);
          node.port.onmessage = ({data:{id, data, last}}) => {
            const take = this.takes.get(id);
            if (!take) return;
            if (data.length) take.blocks.push(data);
            if (last) take.finish?.();
          };
          this.recorder = node;
          return;
        } catch (_) {
          // Older WebViews may not permit worklet modules under file://.
        }
      }
    }
    startRecording() {
      if (this.recording) return;
      this._init();
      const c = this.ctx, id = ++this.takeId;
      const take = {blocks: []};
      this.takes.set(id, take);
      this.recording = id;
      if (this.recorder) {
        this.recorder.port.postMessage(id);
      } else {
        const script = c.createScriptProcessor(2048, 2, 2);
        script.onaudioprocess = ({inputBuffer}) => {
          const l = inputBuffer.getChannelData(0), r = inputBuffer.getChannelData(1);
          const data = new Int16Array(l.length * 2);
          for (let j = 0; j < l.length; j++) {
            data[j * 2] = clamp(l[j] * 32767, -32768, 32767);
            data[j * 2 + 1] = clamp(r[j] * 32767, -32768, 32767);
          }
          take.blocks.push(data);
        };
        this.master.connect(script);
        script.connect(c.destination);
        take.script = script;
      }
    }
    async stopRecording() {
      const id = this.recording, take = this.takes.get(id);
      if (!take) return null;
      this.recording = 0;
      if (take.script) {
        this.master.disconnect(take.script);
        take.script.disconnect();
        take.script.onaudioprocess = null;
      } else {
        await new Promise(resolve => {
          const timer = setTimeout(resolve, 450);
          take.finish = () => { clearTimeout(timer); resolve(); };
          this.recorder.port.postMessage(0);
        });
      }
      this.takes.delete(id);
      return wavBlob(take.blocks, this.ctx.sampleRate);
    }
    setVolume(level) {
      this.volume = clamp(level, 0, 1);
      if (this.ctx) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, .012);
    }
    setBpm(value) {
      this.bpm = clamp(value, 64, 156);
      if (this.echo) this.echo.delayTime.setTargetAtTime(30 / this.bpm, this.ctx.currentTime, .067);
    }
    setPitch(i, value) {
      const level = this.pitch[i] = clamp(Math.round(value), -2, 2);
      if (!this.ctx) return;
      for (const note of this.notes) {
        if (note.e.i !== i) continue;
        const now = this.ctx.currentTime;
        for (const {source, k} of note.sources) {
          source.detune.setTargetAtTime(100 * shift(note.e, level, k), now, .013);
        }
      }
    }
    setVoice(i, on) {
      this.voices[i] = !!on;
      if (!on) {
        this._release(i);
        for (const q of this.queue) q.hits = q.hits.filter(h => h[0] !== i);
      }
    }
    pattern(p = this.preset) {
      const score = this.arrangements[p];
      return this.voices.map((_,i) => score.map(events => events.some(e => e.i === i)));
    }
    setStep(p, i, step, on) {
      const score = this.arrangements[p], events = score?.[step];
      if (!events || !Number.isInteger(i) || i < 0 || i > 4 || !Number.isInteger(step)) return;
      if (events.some(e => e.i === i) === !!on) return;
      if (on) {
        const original = scores[p][step].filter(e => e.i === i);
        if (original.length) events.push(...original);
        else events.push(fillStep(p, i, step));
      } else {
        score[step] = events.filter(e => e.i !== i);
      }
      if (this.preset !== p || !this.playing) return;
      // The audio clock runs ahead of the animation. Update pending notes too.
      if (!on) this._release(i, false, n => !n.e.preview && n.e.step === step);
      for (const q of this.queue) {
        if (q.step !== step) continue;
        if (!on) q.hits = q.hits.filter(h => h[0] !== i);
        else if (q.time > this.ctx.currentTime + .002) this._dispatch(q, i);
      }
    }
    resetBar(p, bar) {
      if (!this.arrangements[p] || !Number.isInteger(bar) || bar < 0 || bar > 3) return;
      for (let step = bar * 16; step < (bar + 1) * 16; step++) {
        for (let i = 0; i < 5; i++) this.setStep(p, i, step, scores[p][step].some(e => e.i === i));
      }
    }
    setBarLoop(index) {
      if (index !== null && (!Number.isInteger(index) || index < 0 || index > 3)) return;
      if (index === this.barLoop) return;
      this.barLoop = index;
      if (index !== null) {
        this._restart(index * 16);
      } else if (this.playing) {
        // A loop boundary may already be in the scheduler's look-ahead window.
        // Replace that pending return with the following bar, preserving the beat.
        const pending = this.queue.find(q => q.step !== null && q.rawStep !== q.step && q.time > this.ctx.currentTime);
        if (pending) {
          this._release(undefined, false, n => !n.e.preview && n.time >= pending.time);
          this.queue = this.queue.filter(q => q.step === null || q.time < pending.time);
          this.nextStep = pending.rawStep;
          this.nextTime = pending.time;
          this._schedule();
        }
      }
    }
    setPreset(index) {
      this.preset = clamp(Math.round(index), 0, presets.length - 1);
      this.setBpm(presets[this.preset].bpm);
      this._restart((this.barLoop ?? 0) * 16);
    }
    _restart(step) {
      this._release();
      this.queue = [];
      this.nextStep = this.step = step;
      if (this.playing) {
        this.nextTime = this.ctx.currentTime + .035;
        this._schedule();
      }
    }
    async play() {
      this._init();
      if (this.playing) {
        if (this.ctx.state !== 'running') await this.ctx.resume();
        return;
      }
      const request = ++this.playRequest;
      await Promise.all([this.ctx.resume(), this.recorderReady]);
      if (this.playing || request !== this.playRequest) return;
      this.playing = true;
      this.nextTime = this.ctx.currentTime + .034;
      this._schedule();
      this.clock = setInterval(() => this._schedule(), 25);
    }
    pause() {
      this.playRequest++;
      clearInterval(this.clock);
      this.playing = false;
      const next = this.queue.find(q => q.step !== null);
      if (next) this.nextStep = next.rawStep;
      this.queue = [];
      this._release();
    }
    _schedule() {
      if (!this.playing) return;
      const now = this.ctx.currentTime;
      if (this.nextTime < now - .035) this.nextTime = now + .012;
      const unit = 15 / this.bpm, s = swing[this.preset];
      while (this.nextTime < now + .155) {
        const rawStep = this.nextStep;
        const step = this.barLoop === null ? rawStep : this.barLoop * 16 + rawStep % 16;
        const q = {step, rawStep, unit, time:this.nextTime, hits:[]};
        this._dispatch(q);
        this._cue(q);
        this.nextStep = (step + 1) % 64;
        this.nextTime += unit * (step % 2 ? 1 - s : 1 + s);
      }
    }
    _dispatch(q, onlyVoice) {
      const score = this.arrangements[this.preset];
      for (const e of score[q.step]) {
        if (!this.voices[e.i] || onlyVoice !== undefined && onlyVoice !== e.i) continue;
        let length = e.len;
        // Shorten sustained sounds before newly inserted notes on the same track.
        if (e.i > 0 && e.i < 4) {
          for (let j = 1; j <= Math.ceil(length); j++) {
            const next = this.barLoop === null ? (q.step + j) % 64 : this.barLoop * 16 + (q.step + j) % 16;
            if (!score[next].some(other => other.i === e.i)) continue;
            const gap = j + ((next % 2) - (q.step % 2)) * swing[e.p];
            length = Math.min(length, gap * .94);
            break;
          }
        }
        const dur = q.unit * length;
        this._sound(e, q.time, dur);
        if (!q.hits.some(h => h[0] === e.i)) q.hits.push([e.i, e.vel, dur, e.vowel]);
      }
    }
    _cue(event) {
      this.queue.push(event);
      this.queue.sort((a, b) => a.time - b.time);
      if (!this.frame) this.frame = requestAnimationFrame(() => this._display());
    }
    _display() {
      this.frame = 0;
      const c = this.ctx;
      const now = c.currentTime - (c.outputLatency || 0) - (c.baseLatency || 0) + .008;
      while (this.queue.length && this.queue[0].time <= now) {
        const {step, time, hits} = this.queue.shift();
        if (step !== null) this.step = step;
        if (time < now - .25) continue;
        if (step !== null) this.onStep(step);
        for (const args of hits) this.onHit(...args);
      }
      if (this.queue.length) this.frame = requestAnimationFrame(() => this._display());
    }
    auditionCell(i, step) {
      this._init();
      const c = this.ctx;
      if (c.state !== 'running') c.resume().catch(() => {});
      this._release(i, true);
      const time = c.currentTime + .009;
      const cell = this.arrangements[this.preset][step].filter(e => e.i === i);
      for (const e of cell) this._sound({...e,preview:true},time,Math.min(.52,15*e.len/this.bpm));
    }
    preview(i) {
      this._init();
      const c = this.ctx;
      if (c.state !== 'running') c.resume().catch(() => {});
      const chord = chords[this.preset][this.step >> 3], time = c.currentTime + .008;
      const note = ['kick', chord[0], chord[2] + 12, 0, chord[3] + 12][i];
      const vowel = ['o','u','a','e','i'][i], dur = [.19,.32,.29,.36,.43][i];
      const e = {i, note, chord, vel: .88, p: this.preset, step: this.step, vowel, preview:true};
      this._release(i, true);
      this._sound(e, time, dur);
      this._cue({step:null, time, hits:[[i, e.vel, dur, vowel]]});
    }
    _release(i, previewsOnly = false, match) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      for (const note of this.notes) {
        if (i !== undefined && note.e.i !== i || previewsOnly && !note.e.preview) continue;
        if (match && !match(note)) continue;
        if (note.time >= now) note.bus.gain.setValueAtTime(0, now);
        else note.bus.gain.setTargetAtTime(0, now, .008);
        for (const {source} of note.sources) source.stop(now + .045);
        this.notes.delete(note);
      }
    }
    _wave(key, harmonics) {
      if (!this.waves.has(key)) {
        const im = new Float32Array([0, ...harmonics]);
        this.waves.set(key, this.ctx.createPeriodicWave(new Float32Array(im.length), im));
      }
      return this.waves.get(key);
    }
    _sound(e, t, dur) {
      const c = this.ctx;
      const {i, note: m, p, vel, vowel} = e;
      const bus = gain(c, vel, this.buses[i]), sources = [];
      const note = {e, sources, bus, time:t};
      this.notes.add(note);
      let pending = 0;
      const start = (source, time, end, k = 0) => {
        sources.push({source, k});
        source.detune.value = 100 * shift(e, this.pitch[i], k);
        pending++;
        source.onended = () => {
          if (--pending === 0) {
            bus.disconnect();
            this.notes.delete(note);
          }
        };
        source.start(time);
        source.stop(end);
      };
      const tone = (wave, f, volume, attack, length, sustain, release, offset = 0, k = 0) => {
        const a = t + offset;
        const g = gain(c, 0, bus), env = g.gain;
        env.setValueAtTime(0, a);
        env.linearRampToValueAtTime(volume, a + attack);
        env.exponentialRampToValueAtTime(volume * sustain, a + length);
        env.exponentialRampToValueAtTime(.00003, a + length + release);
        const source = c.createOscillator();
        if (wave) source.setPeriodicWave(wave);
        source.frequency.value = f;
        source.connect(g);
        start(source, a, a + length + release + .009, k);
        return source;
      };
      if (i === 0) {
        const key = m + p;
        if (!this.kits.has(key)) this.kits.set(key, drum(c, m, p));
        const source = c.createBufferSource();
        source.buffer = this.kits.get(key);
        source.connect(bus);
        start(source, t, t + source.buffer.duration * 1.5);
      } else if (i === 1) {
        const f = hz(m);
        const wave = this._wave('bass'+p, [
          [1,.51,.24,.07,.08,.04,.016],
          [1,.37,.13,.05,.021],
          [1,.61,.39,.26,.15,.12,.07,.045,.04]
        ][p]);
        const base = tone(wave, f, .335, .008, dur, .69, .083);
        base.frequency.setValueAtTime(f * 1.063, t);
        base.frequency.exponentialRampToValueAtTime(f, t + .032);
        const pick = this._wave('pick', [0,.4,.9,.24,.75,.38,.14,.05,.2,.14,.18,.08]);
        tone(pick, f, p === 1 ? .062 : .107, .003, .064, .07, .04);
      } else if (i === 2) {
        const f = hz(m);
        const wave = this._wave(vowel + m, voiceWave(f, vowel));
        const closed = this._wave('u' + m, voiceWave(f, 'u'));
        const attack = Math.min(dur * .52, p === 1 ? .079 : .044);
        const body = tone(wave, f, .18, attack, dur, .79, .097);
        const onset = tone(closed, f, .133, .008, attack + .009, .09, .04);
        for (const src of [body, onset]) {
          src.frequency.setValueAtTime(f * (vowel === 'a' ? .86 : .92), t);
          src.frequency.exponentialRampToValueAtTime(f * 1.008, t + attack);
          src.frequency.exponentialRampToValueAtTime(f, t + attack + .034);
        }
        for (let s = .15; s < dur; s += .018) {
          const vibrato = 1 + .008 * Math.min(1, (s - .14) * 5) * Math.sin(s * 5.3 * TAU);
          body.frequency.linearRampToValueAtTime(f * vibrato, t + s);
        }
        body.frequency.exponentialRampToValueAtTime(f * .944, t + dur + .042);
      } else if (i === 3) {
        const wave = this._wave('keys' + p, [[1,.19,.066,.045,.024],[1,.115,.04,.013],[1,.35,.20,.105,.07,.044]][p]);
        e.chord.slice(1).forEach((midi, k) => {
          const f = hz(midi), offset = k * (p === 1 ? .0082 : .0033);
          const attack = p === 1 ? .022 : .007;
          const amp = [.073,.081,.078][p] * (1 - k * .053);
          tone(wave, f * .9987, amp, attack, dur, .61, p === 1 ? .43 : .19, offset, k);
          tone(null, f * 1.0034, amp * .42, attack, dur, .58, .255, offset + .004, k);
          tone(null, f * (p === 2 ? 2.002 : 4.018), amp * .23, .002, .066, .076, .13, offset, k);
        });
      } else {
        const f = hz(m), life = [.36,.68,.246][p];
        tone(null, f, .127, .003, life, .033, .21);
        tone(null, f * 1.007, .038, .004, life, .04, .21);
        tone(null, f * 2.012, .037, .002, life * .5, .05, .092);
        tone(null, f * 3.984, .016, .001, life * .18, .027, .067);
      }
    }
  }
  FuzzAudio.presets = presets;
  window.FuzzAudio = FuzzAudio;
})();
