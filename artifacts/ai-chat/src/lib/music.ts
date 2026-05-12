/**
 * Procedural romantic ambient music using Web Audio API.
 * Generates a soft pad + slow arpeggio in a love-themed key.
 */

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let isPlaying = false;
let stopFns: Array<() => void> = [];

function getCtx(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext();
  return audioCtx;
}

// Frequencies for a C major pentatonic scale (gentle romantic)
const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

// Chord pads: C maj7, A min7, F maj7, G maj7
const CHORD_FREQS = [
  [261.63, 329.63, 392.0, 493.88],  // C maj7
  [220.0,  261.63, 329.63, 392.0],  // A min7
  [174.61, 220.0,  261.63, 349.23], // F maj7
  [196.0,  246.94, 293.66, 369.99], // G maj7
];

function createPadNote(ac: AudioContext, master: GainNode, freq: number, startTime: number, duration: number, vol = 0.03) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startTime);

  // Add 2nd harmonic for richness
  const osc2 = ac.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2, startTime);
  const gain2 = ac.createGain();
  gain2.gain.setValueAtTime(vol * 0.3, startTime);

  const attackTime = 0.8;
  const releaseTime = 1.2;

  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(vol, startTime + attackTime);
  gain.gain.setValueAtTime(vol, startTime + duration - releaseTime);
  gain.gain.linearRampToValueAtTime(0, startTime + duration);

  osc.connect(gain);
  gain.connect(master);
  osc2.connect(gain2);
  gain2.connect(master);

  osc.start(startTime);
  osc.stop(startTime + duration);
  osc2.start(startTime);
  osc2.stop(startTime + duration);

  return () => {
    try { osc.stop(); } catch {}
    try { osc2.stop(); } catch {}
  };
}

function createArpeggioNote(ac: AudioContext, master: GainNode, freq: number, startTime: number) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq * 2, startTime); // octave up

  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(0.025, startTime + 0.05);
  gain.gain.linearRampToValueAtTime(0, startTime + 0.5);

  osc.connect(gain);
  gain.connect(master);
  osc.start(startTime);
  osc.stop(startTime + 0.6);
}

export function startAmbientMusic(): void {
  if (isPlaying) return;
  isPlaying = true;

  const ac = getCtx();
  if (ac.state === 'suspended') ac.resume();

  masterGain = ac.createGain();
  masterGain.gain.setValueAtTime(0, ac.currentTime);
  masterGain.gain.linearRampToValueAtTime(0.55, ac.currentTime + 2.0);
  masterGain.connect(ac.destination);

  const CHORD_DURATION = 4.0;
  const TOTAL_CHORDS = CHORD_FREQS.length;
  const LOOP_DURATION = CHORD_DURATION * TOTAL_CHORDS; // 16 seconds

  let loopStart = ac.currentTime;
  let loopTimeout: ReturnType<typeof setTimeout>;

  const playLoop = () => {
    if (!isPlaying || !masterGain) return;

    // Chord pads
    CHORD_FREQS.forEach((chord, ci) => {
      const chordStart = loopStart + ci * CHORD_DURATION;
      chord.forEach(freq => {
        createPadNote(ac, masterGain!, freq, chordStart, CHORD_DURATION, 0.025);
      });
    });

    // Gentle arpeggio on pentatonic
    const arpeggioNotes = [0, 2, 4, 5, 4, 2, 0, 1, 2, 4, 5, 7, 5, 4, 2, 0];
    arpeggioNotes.forEach((noteIdx, step) => {
      const noteTime = loopStart + step * (LOOP_DURATION / arpeggioNotes.length);
      if (PENTATONIC[noteIdx]) {
        createArpeggioNote(ac, masterGain!, PENTATONIC[noteIdx], noteTime);
      }
    });

    loopStart += LOOP_DURATION;
    loopTimeout = setTimeout(playLoop, LOOP_DURATION * 1000 - 500);
    stopFns.push(() => clearTimeout(loopTimeout));
  };

  playLoop();
}

export function stopAmbientMusic(): void {
  if (!isPlaying) return;
  isPlaying = false;

  stopFns.forEach(fn => fn());
  stopFns = [];

  if (masterGain && audioCtx) {
    masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 1.0);
    const g = masterGain;
    setTimeout(() => { try { g.disconnect(); } catch {} }, 1200);
    masterGain = null;
  }
}

export function toggleAmbientMusic(): boolean {
  if (isPlaying) {
    stopAmbientMusic();
    return false;
  } else {
    startAmbientMusic();
    return true;
  }
}

export function isAmbientPlaying(): boolean {
  return isPlaying;
}
