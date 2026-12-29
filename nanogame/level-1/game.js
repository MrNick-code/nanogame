"use strict";
const ME = 9.1093837015e-31, HBAR = 1.054571817e-34, Q = 1.602176634e-19;

// E, V0 in eV, d in nm (E < V0). Exact rectangular-barrier transmission.
function physics(E, V0, d) {
  const k = Math.sqrt(2 * ME * E * Q) / HBAR;
  const kap = Math.sqrt(2 * ME * (V0 - E) * Q) / HBAR;
  const s = Math.sinh(kap * d * 1e-9);
  const T = 1 / (1 + V0 * V0 * s * s / (4 * E * (V0 - E)));
  return { k: k * 1e-9, kap: kap * 1e-9, T, R: 1 - T }; // k, kap in 1/nm
}

// target ranges in percent: levels 1-2 fully random, levels 3-5 in three bands
const RANGES = [[0, 100], [0, 100], [0, 30], [30, 60], [60, 100]];
const SCALE = .05;           // a miss of 5 percentage points halves the points
const $ = id => document.getElementById(id);
const sliders = { E: $("E"), V: $("V"), d: $("d") };
const cv = $("view"), g = cv.getContext("2d"), dlg = $("end");
let level, total, goal, p, run, revealed, best = 0, lock = {}, order = [];
try { best = +localStorage.getItem("tunnelling-best") || 0; } catch (e) {}

const val = n => Number(sliders[n].value);
const pct = x => (100 * x).toFixed(x < .1 ? 2 : 1) + " %";

function update(changed) {
  if (val("E") > val("V") - .05) {          // keep E < V0
    if (lock.E || (!lock.V && changed === "E")) sliders.V.value = (val("E") + .05).toFixed(2);
    else sliders.E.value = (val("V") - .05).toFixed(2);
  }
  p = physics(val("E"), val("V"), val("d"));
  for (const n in sliders)
    sliders[n].previousElementSibling.textContent = val(n).toFixed(2) + (n === "d" ? " nm" : " eV");
}

const rnd = (a, b) => Math.round((a + Math.random() * (b - a)) * 100) / 100;
const NAMES = { E: "the electron energy E", V: "the barrier height V₀", d: "the barrier width d" };

// all transmission values the free slider can produce, given the two fixed parameters f
function sweep(free, f) {
  const lo = { E: .2, V: Math.max(.5, f.E + .05), d: .05 }[free];
  const hi = { E: Math.min(4.9, f.V - .05), V: 5, d: 1 }[free];
  const out = [];
  for (let i = Math.round(lo * 100); i <= Math.round(hi * 100); i++) {
    const a = { ...f, [free]: i / 100 };
    if (a.E < a.V - .04) out.push(physics(a.E, a.V, a.d).T);
  }
  return out;
}

// random fixed parameters such that the band [lo, hi] is reachable with at least 8 slider steps
function pick(free, lo, hi) {
  for (let i = 0; i < 5000; i++) {
    const f = { E: rnd(.3, 4), V: rnd(.5, 5), d: rnd(.1, 1) }; delete f[free];
    const ok = sweep(free, f).filter(T => T >= lo && T <= hi);
    if (ok.length >= 8) return { f, goal: Math.round(ok[Math.floor(Math.random() * ok.length)] * 100) / 100 };
  }
  return null;
}

function startLevel() {
  const [lo, hi] = RANGES[level];
  goal = (lo + Math.floor(Math.random() * (hi - lo + 1))) / 100;
  sliders.E.value = 1; sliders.V.value = 2; sliders.d.value = .5;
  lock = {};
  let note = "";
  if (level >= 2) {                                // levels 3-5: two fixed parameters, one free
    const free = order[level - 2], r = pick(free, lo / 100, hi / 100);
    if (r) {
      goal = r.goal;
      for (const n in r.f) { lock[n] = true; sliders[n].value = r.f[n]; }
      note = ` Two parameters are fixed: only ${NAMES[free]} can be changed.`;
    }
  }
  for (const n in sliders) sliders[n].disabled = !!lock[n];
  run = null; revealed = false;
  $("fire").disabled = false; $("next").hidden = true; $("result").hidden = true;
  $("mission").textContent = `Level ${level + 1} of 5: reach a transmission probability of T = ${Math.round(goal * 100)} %.` + note;
  hud(); update();
}
const hud = () => $("hud").textContent = `Total ${total} · Best ${best}`;

function launch() {
  run = { t0: performance.now(), T: p.T, out: 0, back: 0, over: false,
    list: Array.from({ length: 100 }, (_, i) => ({ delay: i * 30, pass: Math.random() < p.T, y: Math.random() * 24 - 12, done: false })) };
  revealed = true;
  $("fire").disabled = true;
  for (const n in sliders) sliders[n].disabled = true;
}

function finish() {
  run.over = true;
  const miss = Math.abs(run.T - goal), pts = Math.round(1000 * SCALE ** 2 / (SCALE ** 2 + miss ** 2));
  total += pts; hud();
  const cells = [["0 %", "Classical T (E < V₀)"], [pct(run.T), "Quantum T, exact"], [pct(1 - run.T), "Reflection R = 1 − T"],
    [`${run.out} / 100`, "Electrons escaped"], [Math.round(goal * 100) + " %", "Target"],
    [(100 * miss).toFixed(2) + " pp", "Distance to target"], ["+" + pts, "Points this level"]];
  $("result").innerHTML = cells.map(c => `<div><b>${c[0]}</b><small>${c[1]}</small></div>`).join("");
  $("result").hidden = false;
  $("next").textContent = level < 4 ? "Next level" : "Finish";
  $("next").hidden = false;
}

function next() {
  if (level < 4) { level++; startLevel(); return; }
  const record = total > best;
  if (record) { best = total; try { localStorage.setItem("tunnelling-best", best); } catch (e) {} }
  dlg.querySelector("p").textContent = `Final score: ${total} of 5000. ${record ? "New best score!" : "Best score: " + best + "."}`;
  dlg.showModal();
}
function restart() { level = 0; total = 0; order = ["E", "V", "d"].sort(() => Math.random() - .5); startLevel(); }
dlg.querySelector("button").onclick = () => { dlg.close(); restart(); };
dlg.addEventListener("cancel", e => e.preventDefault());

// drawing: x in nm from -1.5 to 2.0, energy axis 0 to 5 eV
const X = x => 40 + (x + 1.5) * 214, Y = e => 330 - e * 56;

// exact stationary solution, incident amplitude 1 (returns [Re, Im])
function psi(x, d) {
  const { k, kap } = p, sh = Math.sinh(kap * d), ch = Math.cosh(kap * d);
  const b = (kap * kap - k * k) / (2 * k * kap) * sh, n = ch * ch + b * b;
  const tr = ch / n, ti = -b / n;
  const mul = (a, c) => [tr * a - ti * c, tr * c + ti * a];
  if (x > d) return mul(Math.cos(k * (x - d)), Math.sin(k * (x - d)));
  if (x >= 0) return mul(Math.cosh(kap * (x - d)), k / kap * Math.sinh(kap * (x - d)));
  const [rr, ri] = mul(0, -sh * (k / kap + kap / k) / 2);
  const c = Math.cos(k * x), s = Math.sin(k * x);
  return [c + rr * c + ri * s, s - rr * s + ri * c];
}

function dot(x, y, color, r) {
  g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}
function line(x1, y1, x2, y2, color) {
  g.strokeStyle = color; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}

function frame(now) {
  const d = val("d"), E = val("E"), V = val("V"), y = Y(E);
  g.clearRect(0, 0, 800, 360); g.lineWidth = 1; g.font = "13px sans-serif"; g.fillStyle = "#8a94a8";
  line(40, 330, 790, 330, "#3a4358"); line(40, 330, 40, 20, "#3a4358");
  for (let e = 0; e <= 5; e++) g.fillText(e, 24, Y(e) + 4);
  for (let x = -1; x <= 2; x++) g.fillText(x + " nm", X(x) - 16, 348);
  g.fillText("energy (eV)", 46, 18);
  g.fillStyle = "#7ea2e840"; g.fillRect(X(0), Y(V), X(d) - X(0), 330 - Y(V));
  g.strokeStyle = "#7ea2e8"; g.lineWidth = 2; g.strokeRect(X(0), Y(V), X(d) - X(0), 330 - Y(V));
  g.fillStyle = "#7ea2e8"; g.fillText("V₀", X(0) + 3, Y(V) - 6);
  g.lineWidth = 1; g.setLineDash([6, 6]); line(40, y, 790, y, "#8a94a8"); g.setLineDash([]);
  g.fillStyle = "#8a94a8"; g.fillText("E", 760, y - 6);
  if (revealed) {                           // the wave would give T away, so it is shown only after launch
    const ph = now / 300, c = Math.cos(ph), s = Math.sin(ph);
    g.strokeStyle = "#f1f4fb"; g.beginPath();
    for (let px = 40; px <= 790; px += 2) {
      const [re, im] = psi((px - 40) / 214 - 1.5, d);
      g.lineTo(px, y - 22 * (re * c + im * s));
    }
    g.stroke();
  }
  if (!run) dot(X(-1.5 + (now / 1500 % 1) * 1.45), y, "#f1f4fb", 5);
  else if (!run.over) {
    let done = 0;
    for (const q of run.list) {
      const t = (now - run.t0 - q.delay) / 900;       // 0..1 approach, 1..2 outcome
      if (t < 0) continue;
      if (t >= 1 && !q.done) { q.done = true; q.pass ? run.out++ : run.back++; }
      if (t >= 2) { done++; continue; }
      const x = t < 1 ? -1.5 + 1.5 * t : q.pass ? (t - 1) * 2 : -1.5 * (t - 1);
      dot(X(x), y + q.y, t < 1 ? "#d5dbe8" : q.pass ? "#9cc3ff" : "#e0916b", 4);
    }
    g.fillStyle = "#9cc3ff"; g.fillText("escaped: " + run.out, 690, 20);
    g.fillStyle = "#e0916b"; g.fillText("reflected: " + run.back, 580, 20);
    if (done === 100) finish();
  }
  requestAnimationFrame(frame);
}

for (const n in sliders) sliders[n].addEventListener("input", () => update(n));
$("fire").onclick = launch; $("next").onclick = next; $("restart").onclick = restart;
restart();
requestAnimationFrame(frame);
