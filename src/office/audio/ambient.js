// Procedural shore ambience. Audio starts only after a user gesture, as required by browsers.
import { $ } from '../core/env.js';

let context = null, playing = false, wanted = false, button = null;
let source = null, filter = null, volume = null, cutoffLfo = null, swellLfo = null;

function syncButton() {
  if (!button) return;
  const label = `Ambient Sound ${wanted ? 'On' : 'Off'}`;
  button.setAttribute('aria-pressed', String(wanted));
  button.setAttribute('aria-label', label);
  button.title = label;
}

function makeBrownNoise() {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 5), context.sampleRate);
  const data = buffer.getChannelData(0); let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.025 * white) / 1.025;
    data[i] = last * 4.2;
  }
  return buffer;
}

async function start() {
  if (playing || !wanted) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) { wanted = false; syncButton(); return; }
  try {
    context ||= new AudioContextClass();
    await context.resume();
    filter = context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 560; filter.Q.value = 0.7;
    volume = context.createGain(); volume.gain.value = 0.045;
    source = context.createBufferSource(); source.buffer = makeBrownNoise(); source.loop = true;
    cutoffLfo = context.createOscillator(); cutoffLfo.frequency.value = 0.075;
    const cutoffDepth = context.createGain(); cutoffDepth.gain.value = 190;
    cutoffLfo.connect(cutoffDepth).connect(filter.frequency);
    swellLfo = context.createOscillator(); swellLfo.frequency.value = 0.052;
    const swellDepth = context.createGain(); swellDepth.gain.value = 0.018;
    swellLfo.connect(swellDepth).connect(volume.gain);
    source.connect(filter).connect(volume).connect(context.destination);
    source.start(); cutoffLfo.start(); swellLfo.start(); playing = true;
  } catch {
    wanted = false; playing = false; syncButton();
  }
}

function stop() {
  if (!playing || !context) return;
  const now = context.currentTime;
  volume.gain.cancelScheduledValues(now); volume.gain.setTargetAtTime(0.0001, now, 0.12);
  const oldSource = source, oldFilter = filter, oldVolume = volume, oldCutoff = cutoffLfo, oldSwell = swellLfo;
  try { oldSource.stop(now + 0.45); oldCutoff.stop(now + 0.45); oldSwell.stop(now + 0.45); } catch { /* already stopped */ }
  oldSource.onended = () => { oldSource.disconnect(); oldFilter.disconnect(); oldVolume.disconnect(); oldCutoff.disconnect(); oldSwell.disconnect(); };
  source = filter = volume = cutoffLfo = swellLfo = null; playing = false;
}

export function setup() {
  button = $('btn-ambient');
  try { wanted = localStorage.getItem('office-ambient-sound') === 'on'; } catch { wanted = false; }
  syncButton();
  button.addEventListener('click', async () => {
    wanted = !wanted;
    try { localStorage.setItem('office-ambient-sound', wanted ? 'on' : 'off'); } catch { /* storage blocked */ }
    syncButton();
    if (wanted) await start(); else stop();
  });
  // Restore a saved On preference after the first non-toggle gesture, never on page load.
  addEventListener('pointerdown', (event) => { if (wanted && !playing && !event.target.closest('#btn-ambient')) start(); }, { passive: true });
  addEventListener('keydown', (event) => { if (wanted && !playing && event.target !== button) start(); });
}
