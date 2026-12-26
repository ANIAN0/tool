// A shared noise buffer with independently filtered, slowly changing layers.
export function ambience() {
  const ctx = new AudioContext();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const channels = [640, 4100, 280].map((frequency, i) => {
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = frequency;
    const swell = ctx.createGain();
    const lfo = ctx.createOscillator();
    lfo.frequency.value = [0.12, 0.45, 0.07][i];
    const depth = ctx.createGain();
    depth.gain.value = [0.78, 0.06, 0.4][i];
    lfo.connect(depth).connect(swell.gain);
    const level = ctx.createGain();
    level.gain.value = 0;
    noise
      .connect(filter)
      .connect(swell)
      .connect(level)
      .connect(ctx.destination);
    lfo.start();
    noise.start(0, i);
    return level;
  });
  return {
    set(i: number, value: number) {
      void ctx.resume();
      channels[i].gain.setTargetAtTime(
        value * [0.004, 0.0016, 0.006][i],
        ctx.currentTime,
        0.08,
      );
    },
    close: () => ctx.close(),
  };
}
