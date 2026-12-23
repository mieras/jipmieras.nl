// "Happy Birthday" (melodie: publiek domein) in een eigen bewerking voor een NES-achtige geluidschip.
// Vijf kanalen: twee blokgolven (melodie, akkoorden), een 4-bit driehoek (bas), ruis (drums) en een kick.
// Net als op een NES veranderen toonhoogte en volume 60 keer per seconde, in 16 volumestappen.

const BPM = 92, FPS = 60;
export const ROUND = 24, ROUNDS = 2; // in tellen
export const SECONDS = ROUND * ROUNDS * 60 / BPM;
const S = 2 / 3; // swing: de tweede achtste valt op twee derde van de tel

// [tel, MIDI-noot, lengte in tellen]
export const MELODY = [
  [0, 75, .5], [S, 75, .25], [1, 77, .9], [2, 75, .9], [3, 80, .9], [4, 79, 1.8],
  [6, 75, .5], [6 + S, 75, .25], [7, 77, .9], [8, 75, .9], [9, 82, .9], [10, 80, 1.8],
  [12, 75, .5], [12 + S, 75, .25], [13, 87, .9], [14, 84, .9], [15, 80, .5], [15 + S, 80, .25], [16, 79, .9], [17, 77, .9],
  [18, 85, .5], [18 + S, 85, .25], [19, 84, .9], [20, 80, .9], [21, 82, .9], [22, 80, 1.8],
];
const Ab = [60, 63, 68], Eb = [61, 63, 67], Db = [61, 65, 68];
// [tel, lengte, akkoord, basnoot]; de eerste tel is een opmaat
const CHORDS = [
  [1, 3, Ab, 44], [4, 3, Eb, 51], [7, 3, Eb, 51], [10, 3, Ab, 44], [13, 3, Ab, 44],
  [16, 3, Db, 49], [19, 2, Ab, 51], [21, 1, Eb, 51], [22, 2, Ab, 44],
];

const hz = note => 440 * 2 ** ((note - 69) / 12);
const frameAt = beat => Math.round(beat * 60 / BPM * FPS);

/** Zet de noten om naar frames: per kanaal toonhoogte en volume (0-15). */
function sequence() {
  const length = frameAt(ROUND * ROUNDS);
  const channel = () => ({ freq: new Float32Array(length), vol: new Uint8Array(length), duty: new Float32Array(length).fill(.5) });
  const lead = channel(), chords = channel(), bass = channel(), noise = channel(), kick = channel();
  const put = (ch, beat, beats, fn) => {
    const from = frameAt(beat), n = Math.max(1, Math.round(beats * 60 / BPM * FPS));
    for (let i = 0; i < n && from + i < length; i++) {
      const [freq, vol, duty] = fn(i, n);
      ch.freq[from + i] = freq; ch.vol[from + i] = Math.max(0, Math.round(vol));
      if (duty) ch.duty[from + i] = duty;
    }
  };

  for (let round = 0; round < ROUNDS; round++) {
    const at = round * ROUND;
    for (const [beat, note, len] of MELODY) put(lead, at + beat, len, (i, n) => [
      hz(note + (i > 14 ? .18 * Math.sin((i - 14) * .65) : 0)), // vibrato op lange noten
      i < 2 ? 15 : Math.max(5, 13 - i / 7) * Math.min(1, (n - i) / 4),
      round ? .5 : .25, // tweede ronde: vollere blokgolf
    ]);
    for (const [beat, len, chord, root] of CHORDS) {
      put(bass, at + beat, len - .15, () => [hz(root), 15]);
      // Akkoord als razendsnel arpeggio; eerste ronde na de tel, tweede ronde op elke tel
      for (let b = round ? 0 : Math.min(1, len - 1); b < len; b++) put(chords, at + beat + b, .6, i =>
        [hz(chord[Math.floor(i / 2) % 3] + (round ? 12 : 0)), 9 - i / 4, .125]);
      for (let b = 0; b < len; b++) {
        if (b === 0) put(kick, at + beat, .3, i => [170 * .8 ** i + 45, 15 - i * 1.4]);
        put(noise, at + beat + b, .25, b === 0 ? i => [16000, 5 - i * 2] : i => [9000, 11 - i * 1.4]);
        if (round || b === 2) put(noise, at + beat + b + S, .1, i => [16000, 5 - i * 1.5]);
      }
    }
  }
  return { lead, chords, bass, noise, kick };
}

// De driehoek van de NES: 32 stappen van 4 bits
const TRIANGLE = Float32Array.from({ length: 32 }, (_, i) => (i < 16 ? 15 - i : i - 16) / 7.5 - 1);

// Verzacht de sprong van een blokgolf (PolyBLEP), zodat hoge noten niet vals meefluiten
function blep(phase, step) {
  if (phase < step) { const x = phase / step; return x + x - x * x - 1; }
  if (phase > 1 - step) { const x = (phase - 1) / step; return x * x + x + x + 1; }
  return 0;
}

/** Rekent het hele nummer uit als mono-samples. */
export function renderMusic(rate = 32000) {
  const { lead, chords, bass, noise, kick } = sequence();
  const out = new Float32Array(Math.round(SECONDS * rate));
  const last = lead.vol.length - 1;
  let pLead = 0, pChords = 0, pBass = 0, pKick = 0, pNoise = 0, lfsr = 1, dc = 0;

  const pulse = (phase, step, duty) =>
    (phase < duty ? 1 : -1) + blep(phase, step) - blep((phase + 1 - duty) % 1, step);

  for (let i = 0; i < out.length; i++) {
    const f = Math.min(last, Math.floor(i / rate * FPS));
    let sample = 0;

    let step = lead.freq[f] / rate;
    pLead = (pLead + step) % 1;
    if (lead.vol[f]) sample += pulse(pLead, step, lead.duty[f]) * lead.vol[f] / 15 * .26;

    step = chords.freq[f] / rate;
    pChords = (pChords + step) % 1;
    if (chords.vol[f]) sample += pulse(pChords, step, chords.duty[f]) * chords.vol[f] / 15 * .2;

    pBass = (pBass + bass.freq[f] / rate) % 1; // stil = fase vast, zoals op de chip
    sample += TRIANGLE[Math.floor(pBass * 32)] * .3 * (bass.vol[f] ? 1 : 0);

    pKick = (pKick + kick.freq[f] / rate) % 1;
    if (kick.vol[f]) sample += TRIANGLE[Math.floor(pKick * 32)] * kick.vol[f] / 15 * .4;

    // Ruis uit een 15-bits schuifregister
    for (pNoise += noise.freq[f] / rate; pNoise >= 1; pNoise--) lfsr = (lfsr >> 1) | (((lfsr ^ (lfsr >> 1)) & 1) << 14);
    if (noise.vol[f]) sample += (lfsr & 1 ? 1 : -1) * noise.vol[f] / 15 * .16;

    dc += (sample - dc) * .003; // gelijkspanning eruit, tegen plopjes
    out[i] = (sample - dc) * .6;
  }
  return out;
}

/** Speler: wordt pas aangemaakt na een klik, want browsers staan geluid zonder klik niet toe. */
export function createPlayer() {
  let ctx, buffer, source;
  document.addEventListener('visibilitychange', () => {
    if (source) document.hidden ? ctx.suspend() : ctx.resume();
  });
  return {
    get playing() { return !!source; },
    start() {
      if (source) return;
      if (!ctx) {
        if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhone: ook met de stilteknop aan
        ctx = new AudioContext();
        const samples = renderMusic();
        buffer = ctx.createBuffer(1, samples.length, 32000);
        buffer.copyToChannel(samples, 0);
      }
      ctx.resume();
      source = new AudioBufferSourceNode(ctx, { buffer, loop: true });
      source.connect(ctx.destination);
      source.start();
    },
    stop() {
      source?.stop();
      source = null;
    },
  };
}
