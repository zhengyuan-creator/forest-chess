import type { State } from "./state";
const patterns = [
  [62, 66, 69, 73],
  [59, 62, 66, 69],
  [55, 59, 62, 69],
  [57, 61, 64, 71],
  [59, 62, 66, 73],
  [54, 57, 62, 69],
  [55, 59, 64, 71],
  [57, 62, 64, 69],
];
const phrases = [
  [74, 0, 78, 81, 0, 0, 76, 0],
  [0, 73, 74, 0, 0, 69, 0, 0],
  [71, 0, 0, 74, 0, 81, 78, 0],
  [76, 0, 0, 0, 0, 0, 69, 73],
  [74, 0, 81, 0, 78, 0, 0, 76],
  [0, 0, 73, 74, 0, 0, 69, 0],
  [71, 74, 0, 0, 76, 0, 83, 0],
  [81, 0, 0, 76, 0, 0, 0, 0],
];
const cues = {
  select: [72],
  place: [55, 67],
  capture: [62, 69, 74],
  jump: [60, 67, 74, 81],
  water: [79, 74, 83],
  trap: [65, 57],
  win: [62, 66, 69, 74, 78, 81],
  loss: [71, 69, 66, 62],
  draw: [67, 69, 74],
  undo: [74, 67],
  hint: [76, 83],
  start: [62, 69, 78],
};
export function createAudio() {
  let ctx: AudioContext | undefined,
    music: GainNode,
    effects: GainNode,
    step = 0,
    next = 0,
    playing = false;
  function note(
    bus: GainNode,
    pitch: number,
    when: number,
    len: number,
    amp: number,
    wave: OscillatorType = "sine",
  ) {
    const c = ctx!,
      osc = c.createOscillator(),
      env = c.createGain();
    osc.type = wave;
    osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(amp, when + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, when + len);
    osc.connect(env).connect(bus);
    osc.start(when);
    osc.stop(when + len + 0.01);
  }
  function tick() {
    if (!ctx || !playing || ctx.state !== "running" || document.hidden) return;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.02;
    while (next < ctx.currentTime + 0.22) {
      const bar = Math.floor(step / 8) % 8,
        i = step % 8,
        chord = patterns[bar];
      if (i === 0 || i === 4)
        note(music, chord[i === 0 ? 0 : 2] - 12, next, 1.9, 0.19);
      if (i === 0 || i === 3 || i === 6)
        note(music, chord[i / 3], next, 1.1, 0.085, "triangle");
      const melody = phrases[bar][i];
      if (melody && !(step >= 64 && bar % 2 && i > 3)) {
        const n =
          step >= 64 && bar % 2 === 0 ? chord[(i + 1) % 4] + 12 : melody;
        note(music, n, next, 0.85, 0.12);
        note(music, n + 12, next, 0.23, 0.023);
      }
      step = (step + 1) % 128;
      next += 60 / 96 / 2;
    }
  }
  function sync(s: State, inGame: boolean) {
    if (!ctx) return;
    playing = s.music !== false && s.musicVolume > 0;
    music.gain.setTargetAtTime(
      playing ? (s.musicVolume / 100) * (inGame ? 0.48 : 0.77) : 0,
      ctx.currentTime,
      0.05,
    );
    effects.gain.setTargetAtTime(
      s.sound ? s.effectVolume / 100 : 0,
      ctx.currentTime,
      0.012,
    );
    tick();
  }
  function visibility() {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend().catch(() => {});
    else
      void ctx
        .resume()
        .then(tick)
        .catch(() => {});
  }
  function activate(s: State, inGame: boolean) {
    if (!window.AudioContext || document.hidden) return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        music = ctx.createGain();
        effects = ctx.createGain();
        music.gain.value = effects.gain.value = 0;
        music.connect(ctx.destination);
        effects.connect(ctx.destination);
        sync(s, inGame);
        window.setInterval(tick, 100);
      }
      if (ctx.state !== "running") visibility();
    } catch {
      /* Devices without audio output can still play. */
    }
  }
  function cue(name: keyof typeof cues) {
    if (!ctx || document.hidden || effects.gain.value < 0.0001) return;
    const c = ctx,
      short = name === "place" || name === "select";
    cues[name].forEach((n, i) =>
      note(
        effects,
        n,
        c.currentTime +
          i *
            (short ? 0.018 : name === "win" || name === "loss" ? 0.145 : 0.069),
        short ? 0.13 : 0.42,
        short ? 0.24 : 0.17,
        short ? "triangle" : "sine",
      ),
    );
  }
  return { activate, visibility, sync, cue };
}
