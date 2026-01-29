// ====== RIFERIMENTI DOM ======
const N0Input = document.getElementById("N0");
const KInput = document.getElementById("K");
const rInput = document.getElementById("r");
const dInput = document.getElementById("d");
const noiseInput = document.getElementById("noise");

// Nuovi input
const S0Input = document.getElementById("S0");
const cInput = document.getElementById("c");
const TlagInput = document.getElementById("Tlag");
const tAInput = document.getElementById("tA");
const extraDInput = document.getElementById("extraD");

// Label valori
const rVal = document.getElementById("rVal");
const dVal = document.getElementById("dVal");
const nVal = document.getElementById("nVal");
const cVal = document.getElementById("cVal");
const extraDVal = document.getElementById("extraDVal");

const startBtn = document.getElementById("start");
const pauseBtn = document.getElementById("pause");
const resetBtn = document.getElementById("reset");

const canvas = document.getElementById("chart");
const ctx = canvas.getContext("2d");

// Output
const timeOut = document.getElementById("time");
const populationOut = document.getElementById("population");
const nutrientsOut = document.getElementById("nutrients");

// ====== VARIABILI DEL MODELLO ======
let N = 0;   // popolazione
let S = 1;   // nutrienti [0..1]
let t = 0;   // tempo (step discreti)

let running = false;
let history = [];
let timer = null;

// ====== FUNZIONI ======
function updateLabels() {
  rVal.textContent = `r = ${Number(rInput.value).toFixed(2)}`;
  dVal.textContent = `d = ${Number(dInput.value).toFixed(2)}`;
  nVal.textContent = `noise = ${Number(noiseInput.value).toFixed(2)}`;

  if (cVal) cVal.textContent = `c = ${Number(cInput.value).toFixed(5)}`;
  if (extraDVal) extraDVal.textContent = `+d = ${Number(extraDInput.value).toFixed(2)}`;
}

function resetSimulation() {
  N = Number(N0Input.value);
  S = Number(S0Input.value); // 0..1
  t = 0;

  history = [{ t, N, S }];
  draw();
  updateStats();
}

function step() {
  // Parametri base
  const K = Number(KInput.value);
  let r = Number(rInput.value);
  let d = Number(dInput.value);
  const noise = Number(noiseInput.value);

  // Parametri realistici
  const c = Number(cInput.value);            // consumo nutrienti
  const Tlag = Number(TlagInput.value);      // durata lag phase
  const tA = Number(tAInput.value);          // tempo antibiotico
  const extraD = Number(extraDInput.value);  // incremento mortalità dopo antibiotico

  // 1) Lag phase: all'inizio crescita ridotta (adattamento)
  const adapt = Tlag <= 0 ? 1 : Math.min(1, t / Tlag);

  // 2) Antibiotico: dopo tA aumenta la mortalità
  if (t >= tA) d = d + extraD;

  // 3) Crescita logistica modulata dai nutrienti
  const growth = (r * adapt) * N * (1 - N / K) * S;

  // 4) Mortalità
  const death = d * N;

  // 5) Casualità (rumore)
  const randomEffect = noise * N * (Math.random() - 0.5);

  // 6) Aggiornamento popolazione (vincolo N>=0)
  N = Math.max(0, N + growth - death + randomEffect);

  // 7) Consumo nutrienti (vincolo S>=0)
  S = Math.max(0, S - c * N);

  // 8) Avanza tempo e salva storico
  t += 1;
  history.push({ t, N, S });
  if (history.length > 300) history.shift();

  draw();
  updateStats();
}

function updateStats() {
  timeOut.textContent = t;
  populationOut.textContent = Math.round(N);
  nutrientsOut.textContent = S.toFixed(2);
}

function drawAxes(w, h) {
  ctx.beginPath();
  // asse Y
  ctx.moveTo(40, 10);
  ctx.lineTo(40, h - 30);
  // asse X
  ctx.lineTo(w - 10, h - 30);
  ctx.stroke();

  // etichette
  ctx.fillText("0", 25, h - 30);
  ctx.fillText("1", 25, 16);
  ctx.fillText("t", w - 16, h - 12);
}

function plotLineNormalized(getY01) {
  const w = canvas.width;
  const h = canvas.height;

  const plotW = w - 50;   // da x=40 a x=w-10
  const plotH = h - 40;   // da y=10 a y=h-30

  ctx.beginPath();
  history.forEach((p, i) => {
    const x = 40 + (i / (history.length - 1 || 1)) * plotW;
    const y01 = Math.max(0, Math.min(1, getY01(p)));
    const y = 10 + (1 - y01) * plotH; // 1 in alto, 0 in basso
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function drawLegend() {
  // legenda minimale testuale (senza colori “imposti”)
  // usiamo solo tratteggi diversi per distinguere le linee
  const w = canvas.width;

  ctx.setLineDash([]);
  ctx.fillText("Linea piena: N/K (popolazione normalizzata)", 50, 18);

  ctx.setLineDash([6, 6]);
  ctx.fillText("Linea tratteggiata: S (nutrienti 0..1)", 50, 34);
  ctx.setLineDash([]);
}

function draw() {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Assi
  drawAxes(w, h);

  if (history.length < 2) return;

  // 1) Disegna N/K (linea piena)
  const K = Number(KInput.value);
  ctx.setLineDash([]); // piena
  plotLineNormalized(p => (K > 0 ? p.N / K : 0));

  // 2) Disegna S (nutrienti) (linea tratteggiata)
  ctx.setLineDash([6, 6]);
  plotLineNormalized(p => p.S);

  ctx.setLineDash([]);
  drawLegend();
}

// ====== EVENTI ======
rInput.addEventListener("input", () => { updateLabels(); draw(); });
dInput.addEventListener("input", () => { updateLabels(); draw(); });
noiseInput.addEventListener("input", () => { updateLabels(); draw(); });

cInput.addEventListener("input", () => { updateLabels(); draw(); });
extraDInput.addEventListener("input", () => { updateLabels(); draw(); });

KInput.addEventListener("input", () => draw());
N0Input.addEventListener("change", () => resetSimulation());
S0Input.addEventListener("change", () => resetSimulation());

TlagInput.addEventListener("change", () => resetSimulation());
tAInput.addEventListener("change", () => draw());

startBtn.addEventListener("click", () => {
  if (!running) {
    running = true;
    timer = setInterval(step, 100);
  }
});

pauseBtn.addEventListener("click", () => {
  running = false;
  clearInterval(timer);
});

resetBtn.addEventListener("click", () => {
  running = false;
  clearInterval(timer);
  resetSimulation();
});

// ====== AVVIO ======
updateLabels();
resetSimulation();