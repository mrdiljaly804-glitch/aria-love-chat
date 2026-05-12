let ctx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

export function playClick() {
  try {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, ac.currentTime + 0.08);
    gain.gain.setValueAtTime(0.12, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.12);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.12);
  } catch {
    /* ignore */
  }
}

export function playSend() {
  try {
    const ac = getCtx();

    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const gain = ac.createGain();

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ac.destination);

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(660, ac.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(1200, ac.currentTime + 0.15);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, ac.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(1400, ac.currentTime + 0.15);

    gain.gain.setValueAtTime(0.08, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.25);

    osc1.start(ac.currentTime);
    osc1.stop(ac.currentTime + 0.25);
    osc2.start(ac.currentTime);
    osc2.stop(ac.currentTime + 0.25);
  } catch {
    /* ignore */
  }
}

export function playDelete() {
  try {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, ac.currentTime + 0.1);
    gain.gain.setValueAtTime(0.1, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.14);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.14);
  } catch {
    /* ignore */
  }
}
