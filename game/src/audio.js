// Emberwild sound: tiny synthesised blips through WebAudio, no audio files,
// so the game stays offline and self-contained.
export function createAudio() {
  let context = null;
  function ensure() {
    if (!context) {
      try {
        context = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') void context.resume();
    return context;
  }
  function tone(frequency, duration, type, volume) {
    const ctx = ensure();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }
  return {
    chop() { tone(180, 0.08, 'square', 0.05); },
    pickup() { tone(660, 0.12, 'sine', 0.07); tone(880, 0.14, 'sine', 0.05); },
    build() { tone(220, 0.15, 'triangle', 0.08); tone(330, 0.2, 'triangle', 0.07); },
    hurt() { tone(110, 0.25, 'sawtooth', 0.09); },
    wolf() { tone(320, 0.5, 'sawtooth', 0.04); tone(240, 0.6, 'sawtooth', 0.04); },
    dawn() { tone(523, 0.3, 'sine', 0.06); tone(784, 0.4, 'sine', 0.05); },
  };
}
