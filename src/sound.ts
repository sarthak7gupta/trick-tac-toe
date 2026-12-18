let context: AudioContext | undefined;
let voices = 0;
export function unlock() {
  if (!window.AudioContext) return;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume().catch(() => {});
}
export function chime(event: "X" | "O" | "win" | "tie" | "loss") {
  const ctx = context;
  if (!ctx || ctx.state !== "running" || document.hidden) return;
  const notes = {
    X: [392],
    O: [523],
    win: [523, 659, 784, 1046],
    tie: [440, 440],
    loss: [392, 330, 262],
  };
  notes[event].forEach((frequency, i) => {
    if (voices >= 8) return;
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      time = ctx.currentTime + i * 0.09;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.075, time + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
    osc.connect(gain).connect(ctx.destination);
    voices++;
    osc.onended = () => {
      voices--;
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(time);
    osc.stop(time + 0.23);
  });
}
