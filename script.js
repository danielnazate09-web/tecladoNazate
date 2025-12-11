// === ELEMENTOS DEL DOM ===
const pianoKeys = document.querySelectorAll(".piano-keys .key"),
      volumeSlider = document.querySelector(".volume-slider input"),
      keysCheckbox = document.querySelector(".keys-checkbox input"),
      baseFreqSlider = document.getElementById("baseFreq"),
      baseFreqValue = document.getElementById("baseFreqValue");

let allKeys = [];

// === WEB AUDIO API ===
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let gainNode = audioCtx.createGain();
gainNode.connect(audioCtx.destination);
gainNode.gain.value = parseFloat(volumeSlider.value);

// === OBJETO PARA OSCILADORES ACTIVOS ===
const activeOscillators = {}; // key: oscilador

// === ORDEN DE TECLAS ===
const keyOrder = [
    "a","w","s","e","d","f","t","g","y","h",
    "u","j","k","o","l","p",";"
];

// === ACTUALIZAR FRECUENCIA BASE EN TIEMPO REAL ===
baseFreqSlider.addEventListener("input", () => {
    baseFreqValue.textContent = parseFloat(baseFreqSlider.value).toFixed(2);
});

// === FUNCIÓN PARA OBTENER FRECUENCIA DE UNA TECLA ===
function getFreq(key) {
    const baseFreq = parseFloat(baseFreqSlider.value);
    const index = keyOrder.indexOf(key);
    if (index === -1) return null;

    // Fórmula: F = F0 * 2^(n/12)
    return baseFreq * Math.pow(2, index / 12);
}

// === REPRODUCIR NOTA LARGA ===
function playTuneStart(key) {
    if (activeOscillators[key]) return; // ya está sonando

    const freq = getFreq(key);
    if (!freq) return;

    const osc = audioCtx.createOscillator();
    osc.type = "sine"; // puedes cambiar a 'square', 'triangle', 'sawtooth'
    osc.frequency.value = freq;
    osc.connect(gainNode);
    osc.start();

    activeOscillators[key] = osc;

    // Animación tecla
    const clickedKey = document.querySelector(`[data-key="${key}"]`);
    clickedKey.classList.add("active");
}

function playTuneStop(key) {
    const osc = activeOscillators[key];
    if (!osc) return;
    osc.stop();
    delete activeOscillators[key];

    // Animación tecla
    const clickedKey = document.querySelector(`[data-key="${key}"]`);
    clickedKey.classList.remove("active");
}

// === TECLAS CLICABLES ===
pianoKeys.forEach(key => {
    allKeys.push(key.dataset.key);

    key.addEventListener("mousedown", () => playTuneStart(key.dataset.key));
    key.addEventListener("mouseup", () => playTuneStop(key.dataset.key));
    key.addEventListener("mouseleave", () => playTuneStop(key.dataset.key));
});

// === TECLADO FÍSICO ===
document.addEventListener("keydown", (e) => {
    if (allKeys.includes(e.key)) playTuneStart(e.key);
});

document.addEventListener("keyup", (e) => {
    if (allKeys.includes(e.key)) playTuneStop(e.key);
});

// === CONTROL DE VOLUMEN ===
volumeSlider.addEventListener("input", (e) => {
    gainNode.gain.value = parseFloat(e.target.value);
});

// === MOSTRAR / OCULTAR LETRAS ===
keysCheckbox.addEventListener("click", () => {
    pianoKeys.forEach(key => key.classList.toggle("hide"));
});
