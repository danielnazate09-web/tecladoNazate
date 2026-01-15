const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();

/* ================= MASTER ================= */
const analyser = audioCtx.createAnalyser();
analyser.fftSize = 2048;

const masterGain = audioCtx.createGain();
masterGain.gain.value = 0.5;

/* ================= FILTROS ================= */
const highPass = audioCtx.createBiquadFilter();
highPass.type = "highpass";
highPass.frequency.value = 20;
highPass.Q.value = 0.7;

const lowPass = audioCtx.createBiquadFilter();
lowPass.type = "lowpass";
lowPass.frequency.value = 8000;
lowPass.Q.value = 0.7;

/* Cadena */
masterGain.connect(highPass);
highPass.connect(lowPass);
lowPass.connect(analyser);
analyser.connect(audioCtx.destination);

/* ================= UI ================= */
const pianoKeys = document.querySelectorAll(".key");
const volume = document.getElementById("volume");
const foSlider = document.getElementById("foSlider");
const foValue = document.getElementById("foValue");

const waveform1 = document.getElementById("waveform1");
const waveform2 = document.getElementById("waveform2");
const waveform1Level = document.getElementById("waveform1Level");
const waveform2Level = document.getElementById("waveform2Level");

const harmonics1 = document.getElementById("harmonics1");
const harmonics2 = document.getElementById("harmonics2");
const harmonics1Level = document.getElementById("harmonics1Level");
const harmonics2Level = document.getElementById("harmonics2Level");

const lfoRate = document.getElementById("lfoRate");
const lfoDepth = document.getElementById("lfoDepth");
const lfoRateValue = document.getElementById("lfoRateValue");

/* Filtros UI */
const hpfCutoff = document.getElementById("hpfCutoff");
const lpfCutoff = document.getElementById("lpfCutoff");
const hpfValue = document.getElementById("hpfValue");
const lpfValue = document.getElementById("lpfValue");

/* ================= FFT ================= */
const canvas = document.getElementById("fftCanvas");
const ctx = canvas.getContext("2d");

function drawFFT() {
  requestAnimationFrame(drawFFT);
  const data = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(data);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const barWidth = canvas.width / data.length;

  data.forEach((v, i) => {
    ctx.fillStyle = "#ffeb3b";
    ctx.fillRect(i * barWidth, canvas.height, barWidth, -v / 2);
  });
}
drawFFT();

/* ================= LFO ================= */
const lfoOsc = audioCtx.createOscillator();
const lfoGain = audioCtx.createGain();
lfoOsc.type = "sine";
lfoOsc.frequency.value = lfoRate.value;
lfoGain.gain.value = lfoDepth.value;
lfoOsc.connect(lfoGain);
lfoOsc.start();

/* ================= TECLADO ================= */
const allKeys = [...pianoKeys].map(k => k.dataset.key);
const activeNotes = {};
const keysPressed = {};

function createHarmonics(freq, type, count, level, destination) {
  const harmonics = [];
  for (let n = 2; n <= count; n++) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq * n;
    gain.gain.value = level / n;
    osc.connect(gain);
    gain.connect(destination);
    osc.start();
    harmonics.push({ osc });
  }
  return harmonics;
}

function playNote(key) {
  if (activeNotes[key]) return;

  const index = allKeys.indexOf(key);
  if (index === -1) return;
  if (audioCtx.state === "suspended") audioCtx.resume();

  const freq = foSlider.value * Math.pow(2, index / 12);

  const noteGain = audioCtx.createGain();
  noteGain.gain.value = volume.value;

  const osc1 = audioCtx.createOscillator();
  const g1 = audioCtx.createGain();
  osc1.type = waveform1.value;
  osc1.frequency.value = freq;
  g1.gain.value = waveform1Level.value;

  const osc2 = audioCtx.createOscillator();
  const g2 = audioCtx.createGain();
  osc2.type = waveform2.value;
  osc2.frequency.value = freq;
  g2.gain.value = waveform2Level.value;

  lfoGain.connect(g1.gain);

  osc1.connect(g1);
  osc2.connect(g2);
  g1.connect(noteGain);
  g2.connect(noteGain);
  noteGain.connect(masterGain);

  const harmonics = [
    ...createHarmonics(freq, waveform1.value, harmonics1.value, harmonics1Level.value, noteGain),
    ...createHarmonics(freq, waveform2.value, harmonics2.value, harmonics2Level.value, noteGain)
  ];

  osc1.start();
  osc2.start();

  activeNotes[key] = { osc1, osc2, harmonics, noteGain };
  document.querySelector(`[data-key="${key}"]`).classList.add("active");
}

function stopNote(key) {
  const note = activeNotes[key];
  if (!note) return;

  note.osc1.stop();
  note.osc2.stop();
  note.harmonics.forEach(h => h.osc.stop());
  note.noteGain.disconnect();
  delete activeNotes[key];

  document.querySelector(`[data-key="${key}"]`).classList.remove("active");
}

/* ================= EVENTOS ================= */
pianoKeys.forEach(k => {
  k.onmousedown = () => playNote(k.dataset.key);
  k.onmouseup = () => stopNote(k.dataset.key);
  k.onmouseleave = () => stopNote(k.dataset.key);
});

document.addEventListener("keydown", e => {
  const key = e.key.toLowerCase();
  if (!allKeys.includes(key) || keysPressed[key]) return;
  keysPressed[key] = true;
  playNote(key);
});

document.addEventListener("keyup", e => {
  const key = e.key.toLowerCase();
  keysPressed[key] = false;
  stopNote(key);
});

/* ================= CONTROLES ================= */
volume.oninput = () => masterGain.gain.value = volume.value;
foSlider.oninput = () => foValue.textContent = foSlider.value;

lfoRate.oninput = () => {
  lfoOsc.frequency.value = lfoRate.value;
  lfoRateValue.textContent = lfoRate.value + " Hz";
};

lfoDepth.oninput = () => lfoGain.gain.value = lfoDepth.value;

/* Filtros */
hpfCutoff.oninput = () => {
  highPass.frequency.value = hpfCutoff.value;
  hpfValue.textContent = hpfCutoff.value + " Hz";
};

lpfCutoff.oninput = () => {
  lowPass.frequency.value = lpfCutoff.value;
  lpfValue.textContent = lpfCutoff.value + " Hz";
};














