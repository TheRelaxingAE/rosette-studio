// Rosette Studio: an engraved pattern generator. Plain JavaScript, no dependencies.
const $ = id => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = t => 1 - Math.pow(1 - t, 3);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ---------- Settings ----------

// Every control: key, label, min, max, step, how the value is shown, and its short name in the share link.
const SHAPE = [
  ["petals", "Petals", 3, 48, 1, v => v, "p"],
  ["layers", "Layers", 1, 40, 1, v => v, "l"],
  ["depth", "Depth", 0, .48, .01, v => Math.round(v * 100) + "%", "d"],
  ["twist", "Twist", 0, 1, .01, v => Math.round(v * 100) + "%", "t"],
];
const DETAIL = [
  ["taper", "Taper", 0, .04, .001, v => (v * 100).toFixed(1) + "%", "a"],
  ["ripple", "Ripple", 0, 1, .01, v => Math.round(v * 100) + "%", "r"],
  ["freq", "Ripple freq", 2, 8, 1, v => "×" + v, "f"],
  ["weight", "Line width", .2, 2.4, .05, v => v.toFixed(2), "w"],
  ["alpha", "Opacity", .2, 1, .01, v => Math.round(v * 100) + "%", "o"],
];
// Light is kept apart from the shape: presets and Randomize change the shape and leave the glow as you set it.
const LIGHT = [
  ["glow", "Glow", 0, 1, .01, v => Math.round(v * 100) + "%", "g"],
];
const CONTROLS = [...SHAPE, ...DETAIL];
const SAVED = [...CONTROLS, ...LIGHT];
const COLORS = ["#f5c84b", "#e8e4da", "#7cc4ff", "#ff8a7a", "#9be3a4"];

const BASE = { petals: 5, layers: 4, depth: .36, twist: 0, taper: 0, ripple: 0, freq: 3, weight: .7, alpha: .8 };
const PRESETS = [
  ["Classic", {}],
  ["Pro", { petals: 8, layers: 6 }],
  ["Ultimate", { petals: 10, layers: 2, depth: .44, twist: .99, taper: .04, ripple: .45, freq: 6, weight: .2, alpha: 1 }],
  ["Banknote", { petals: 18, layers: 12, depth: .22, ripple: .3, freq: 2, weight: .5 }],
  ["Watch dial", { petals: 30, layers: 22, depth: .12, taper: .02, weight: .45 }],
  ["Bloom", { petals: 7, layers: 14, depth: .44, twist: .18, taper: .02, weight: .5 }],
  ["Coin", { petals: 16, layers: 10, depth: .24, ripple: .5, freq: 2, weight: .6 }],
  ["Spiral", { petals: 9, layers: 30, depth: .3, twist: .5, taper: .022, weight: .45 }],
].map(([name, values]) => ({ name, values: { ...BASE, ...values } }));

let state = { ...BASE, line: COLORS[0], line2: "#7cc4ff", twoTone: false, glow: .55, glowOn: "all", bg: "night", motion: reduced ? "still" : "spin" };

// ---------- Drawing ----------

// One closed line per layer. Each layer is a rose curve: its radius swings in and out "petals" times per turn.
// "open" runs from 0 (every layer is a plain circle) to 1 (fully drawn), which lets one pattern fold into the next.
function layerPaths(s, open = 1, size = 400, quality = 1) {
  const c = size / 2, R = size * .475, base = .97 - s.depth;
  const fastest = s.petals * (s.ripple > 0 ? s.freq : 1);
  const N = Math.round(clamp(fastest * 10, 360, 3000) * quality);
  const digits = size >= 400 ? 1 : 2;
  const out = [];
  for (let j = 0; j < s.layers; j++) {
    const phase = (j / s.layers + j * s.twist / s.petals) * Math.PI * 2;
    const scale = Math.max(.12, 1 - j * s.taper);
    let d = "";
    for (let k = 0; k < N; k++) {
      const t = k / N * Math.PI * 2;
      const wave = (1 - s.ripple) * Math.cos(s.petals * t + phase) + s.ripple * Math.cos(s.freq * s.petals * t + phase * s.freq);
      const r = R * scale * (base + s.depth * open * wave);
      d += (k ? "L" : "M") + (c + r * Math.cos(t)).toFixed(digits) + " " + (c + r * Math.sin(t)).toFixed(digits);
    }
    out.push(d + "Z");
  }
  return out;
}

const strokeFor = (s, j) => s.twoTone && j % 2 ? s.line2 : s.line;
function pathsMarkup(s, open, size, quality) {
  return layerPaths(s, open, size, quality).map((d, j) => '<path d="' + d + '" stroke="' + strokeFor(s, j) + '"/>').join("");
}

// The glow: two soft blurred copies of the lines (a tight one and a wide one) under the sharp lines,
// plus a faint halo of light behind the whole pattern. "g" runs from 0 (off) to about 1.6 (the peak of a heartbeat).
function glowDefs(s, g, selective = s.glowOn !== "all") {
  if (g < .005) return "";
  // When only some lines glow, the light stays close to them, like lit threads, instead of filling the whole pattern.
  const tight = (selective ? .8 + 1.4 * g : 1.2 + 2.5 * g).toFixed(2), wide = (selective ? 3 + 6 * g : 6 + 16 * g).toFixed(2);
  const strength = Math.min(3.6, (selective ? 3.2 : 2.6) * g).toFixed(3), halo = selective ? .45 : 1;
  return '<defs><filter id="glow" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">'
    + '<feGaussianBlur in="SourceGraphic" stdDeviation="' + tight + '" result="tight"/>'
    + '<feGaussianBlur in="SourceGraphic" stdDeviation="' + wide + '" result="wide"/>'
    + '<feMerge result="both"><feMergeNode in="wide"/><feMergeNode in="tight"/></feMerge>'
    + '<feComponentTransfer in="both" result="soft"><feFuncA type="linear" slope="' + strength + '"/></feComponentTransfer>'
    + '<feMerge><feMergeNode in="soft"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
    + '<radialGradient id="halo"><stop offset="0" stop-color="' + s.line + '" stop-opacity="' + Math.min(.5, .32 * g * halo).toFixed(3) + '"/>'
    + '<stop offset=".55" stop-color="' + s.line + '" stop-opacity="' + Math.min(.18, .1 * g * halo).toFixed(3) + '"/>'
    + '<stop offset="1" stop-color="' + s.line + '" stop-opacity="0"/></radialGradient></defs>'
    + '<circle cx="200" cy="200" r="200" fill="url(#halo)"/>';
}
// Which lines glow: all of them, every 2nd, every 3rd, or a single one. "shift" moves the glow along to other lines
// (Pulse moves it one line further on every heartbeat).
const GLOW_ON = { all: 1, "2": 2, "3": 3, one: 0 };
function glows(s, j, shift) {
  const step = GLOW_ON[s.glowOn] ?? 1;
  if (step === 1) return true;
  const n = step || s.layers;                                  // "one": exactly one line out of all of them
  return (j + shift) % n === 0;
}

// The sharp lines, split in two: lines without glow first, then the glowing lines on top through the glow filter.
// When only some lines glow, the others dim a little so the lit ones stand out.
function patternMarkup(s, open, quality, g, shift) {
  const plain = [], lit = [];
  const selective = s.glowOn !== "all";
  layerPaths(s, open, 400, quality).forEach((d, j) => {
    const path = '<path d="' + d + '" stroke="' + strokeFor(s, j) + '"/>';
    (g >= .005 && glows(s, j, shift) ? lit : plain).push(path);
  });
  const dim = selective && lit.length ? 1 - .5 * Math.min(1, g) : 1;
  const attrs = 'fill="none" stroke-width="' + s.weight + '" stroke-linejoin="round"';
  return (plain.length ? '<g ' + attrs + ' stroke-opacity="' + (s.alpha * dim).toFixed(3) + '">' + plain.join("") + "</g>" : "")
    + (lit.length ? '<g ' + attrs + ' stroke-opacity="' + (selective ? Math.min(1, s.alpha + .15) : s.alpha) + '" filter="url(#glow)">' + lit.join("") + "</g>" : "");
}

let spin = 0, breath = 1, beat = 0, shift = 0;
function draw(open = 1, from) {
  const s = from || state;
  const g = state.glow * (state.motion === "pulse" ? .45 + 1.15 * beat : 1);
  const k = 1 + .018 * beat;                                   // the pattern swells slightly on each beat
  const transform = "rotate(" + spin.toFixed(2) + " 200 200)" + (beat ? " translate(200 200) scale(" + k.toFixed(4) + ") translate(-200 -200)" : "");
  $("art").innerHTML = glowDefs(state, g) + '<g transform="' + transform + '">'
    + patternMarkup({ ...s, glowOn: state.glowOn }, open * breath, state.motion === "still" ? 1 : .6, g, shift) + "</g>";
}

// A full, standalone SVG file of the current pattern, glow included.
function svgFile(px = 2048) {
  const bg = { night: "#0d0e14", paper: "#f3efe6" }[state.bg];
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="' + px + '" height="' + px + '">'
    + (bg ? '<rect width="400" height="400" fill="' + bg + '"/>' : "")
    + glowDefs(state, state.glow) + patternMarkup(state, 1, 1, state.glow, 0) + "</svg>";
}

function updateStat() {
  const kb = new Blob([svgFile()]).size / 1024;
  $("stat").textContent = state.layers + (state.layers === 1 ? " line" : " lines") + " · " + (kb < 1000 ? Math.round(kb) + " KB" : (kb / 1024).toFixed(1) + " MB") + " SVG";
}

// ---------- Folding between presets ----------

let run = 0, folding = false;
function morph(next) {
  const from = { ...state }, mine = ++run;
  Object.assign(state, next);
  if (reduced) { folding = false; draw(); return; }
  const t0 = performance.now(), FOLD = 190, OPEN = 380;
  folding = true;
  (function frame(now) {
    if (mine !== run) return;
    const t = now - t0;
    if (t < FOLD) draw(1 - ease(t / FOLD), from);
    else draw(ease(Math.min(1, (t - FOLD) / OPEN)));
    if (t < FOLD + OPEN) requestAnimationFrame(frame);
    else { folding = false; draw(); }
  })(t0);
}

// ---------- Motion ----------

let last = 0;
function tick(now) {
  if (state.motion === "still") { last = 0; return; }
  const dt = last ? Math.min(64, now - last) : 16;
  last = now;
  if (state.motion === "spin") spin = (spin + dt * .006) % 360;
  if (state.motion === "breathe") breath = .82 + .18 * (.5 + .5 * Math.cos(now / 900));
  if (state.motion === "pulse") { beat = heartbeat(now); shift = Math.floor(now / 1150); }
  if (!folding) draw();
  requestAnimationFrame(tick);
}
// A heartbeat: a strong beat, a softer one right after, then a rest. Returns 0 (rest) to about 1 (the peak).
function heartbeat(now) {
  const t = (now % 1150) / 1150;
  const pulse = (at, width) => Math.exp(-(((t - at) / width) ** 2));
  return Math.min(1, pulse(.08, .05) + .65 * pulse(.3, .06));
}
function setMotion(m) {
  const was = state.motion;
  state.motion = m;
  if (m !== "breathe") breath = 1;
  if (m !== "spin") spin = 0;
  if (m !== "pulse") beat = shift = 0;
  if (m === "pulse" && state.glow < .2) { state.glow = .6; paintControls(); }   // a heartbeat needs light to beat with
  document.querySelectorAll("[data-motion]").forEach(b => b.setAttribute("aria-checked", b.dataset.motion === m));
  if (was === "still" && m !== "still") requestAnimationFrame(tick);
  if (m === "still") draw();
}

// ---------- The controls ----------

function rangeRow([key, label, min, max, step, fmt]) {
  const row = document.createElement("label");
  row.className = "row";
  row.innerHTML = '<span class="name"></span><input type="range"><output></output>';
  row.querySelector(".name").textContent = label;
  const input = row.querySelector("input"), out = row.querySelector("output");
  Object.assign(input, { min, max, step, id: "in-" + key });
  input.addEventListener("input", () => {
    state[key] = Number(input.value);
    markPreset(); paintControls(); draw(); changed();
  });
  row.paint = () => {
    input.value = state[key];
    out.textContent = fmt(state[key]);
    input.style.setProperty("--p", (state[key] - min) / (max - min) * 100 + "%");
  };
  return row;
}
const rows = [];
SHAPE.forEach(c => { const r = rangeRow(c); rows.push(r); $("shape").append(r); });
DETAIL.forEach(c => { const r = rangeRow(c); rows.push(r); $("detail").append(r); });
LIGHT.forEach(c => { const r = rangeRow(c); rows.push(r); $("light").append(r); });

PRESETS.forEach((p, i) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "preset"; b.dataset.i = i;
  b.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".35" stroke-opacity=".9">'
    + layerPaths({ ...p.values, layers: Math.min(p.values.layers, 14), taper: p.values.taper }, 1, 64, 1).map(d => '<path d="' + d + '"/>').join("")
    + "</g></svg><span></span>";
  b.querySelector("span").textContent = p.name;
  b.addEventListener("click", () => { morph({ ...p.values }); markPreset(); paintControls(); changed(); });
  $("presets").append(b);
});
function markPreset() {
  const keys = CONTROLS.map(c => c[0]);
  document.querySelectorAll(".preset").forEach(b => {
    const v = PRESETS[b.dataset.i].values;
    b.setAttribute("aria-pressed", keys.every(k => Math.abs(v[k] - state[k]) < 1e-9));
  });
}

COLORS.forEach(c => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "swatch"; b.style.setProperty("--c", c); b.dataset.color = c;
  b.setAttribute("aria-label", "Line color " + c);
  b.addEventListener("click", () => setColor(c));
  $("lineSwatches").append(b);
});
$("line").addEventListener("input", e => setColor(e.target.value));
$("line2").addEventListener("input", e => { state.line2 = e.target.value; draw(); changed(); });
$("twoTone").addEventListener("change", e => { state.twoTone = e.target.checked; paintControls(); draw(); changed(); });
document.querySelectorAll("[data-bg]").forEach(b => b.addEventListener("click", () => { state.bg = b.dataset.bg; paintControls(); changed(); }));
document.querySelectorAll("[data-glow-on]").forEach(b => b.addEventListener("click", () => {
  state.glowOn = b.dataset.glowOn;
  if (state.glow < .2) state.glow = .6;                        // choosing which lines glow should show some glow
  paintControls(); draw(); changed();
}));
document.querySelectorAll("[data-motion]").forEach(b => b.addEventListener("click", () => { setMotion(b.dataset.motion); changed(); }));

function setColor(c) { state.line = c.toLowerCase(); paintControls(); draw(); changed(); }

// The interface picks up the line color, with dark or light text on top depending on how bright it is.
function paintAccent() {
  const [r, g, b] = state.line.slice(1).match(/../g).map(h => parseInt(h, 16) / 255)
    .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  const lum = .2126 * r + .7152 * g + .0722 * b;
  document.documentElement.style.setProperty("--accent", state.line);
  document.documentElement.style.setProperty("--ink", lum > .18 ? "#17130a" : "#ffffff");
}

function paintControls() {
  rows.forEach(r => r.paint());
  document.querySelectorAll(".swatch").forEach(b => b.setAttribute("aria-pressed", b.dataset.color === state.line));
  $("line").value = state.line;
  $("line2").value = state.line2;
  $("line2").disabled = !state.twoTone;
  $("twoTone").checked = state.twoTone;
  document.querySelectorAll("[data-bg]").forEach(b => b.setAttribute("aria-checked", b.dataset.bg === state.bg));
  document.querySelectorAll("[data-glow-on]").forEach(b => b.setAttribute("aria-checked", b.dataset.glowOn === state.glowOn));
  document.querySelectorAll("[data-motion]").forEach(b => b.setAttribute("aria-checked", b.dataset.motion === state.motion));
  $("plate").className = "plate " + state.bg;
  paintAccent();
}

// ---------- The share link ----------

// The whole pattern lives in the address, e.g. #p=24&l=18&d=0.16..., so a copied link reopens it exactly.
function toHash() {
  const q = new URLSearchParams();
  SAVED.forEach(([key, , , , , , short]) => q.set(short, +state[key].toFixed(3)));
  q.set("c", state.line.slice(1));
  if (state.twoTone) q.set("c2", state.line2.slice(1));
  if (state.glowOn !== "all") q.set("gl", state.glowOn);
  q.set("bg", state.bg);
  q.set("m", state.motion);
  return "#" + q;
}
function fromHash() {
  const q = new URLSearchParams(location.hash.slice(1));
  SAVED.forEach(([key, , min, max, step, , short]) => {
    const v = Number(q.get(short));
    if (q.has(short) && Number.isFinite(v)) state[key] = clamp(step >= 1 ? Math.round(v) : v, min, max);
  });
  const hex = v => /^[0-9a-f]{6}$/i.test(v || "") ? "#" + v.toLowerCase() : null;
  state.line = hex(q.get("c")) || state.line;
  if (hex(q.get("c2"))) { state.line2 = hex(q.get("c2")); state.twoTone = true; }
  if (["night", "paper", "none"].includes(q.get("bg"))) state.bg = q.get("bg");
  state.glowOn = q.get("gl") in GLOW_ON ? q.get("gl") : "all";
  if (["still", "breathe", "spin", "pulse"].includes(q.get("m"))) state.motion = q.get("m");
}
let hashTimer;
function changed() {
  clearTimeout(hashTimer);
  hashTimer = setTimeout(() => { history.replaceState(null, "", toHash()); updateStat(); }, 150);
}

// ---------- Actions ----------

let toastTimer;
function toast(text) {
  $("toast").textContent = text;
  $("toast").classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("on"), 1800);
}
async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done); }
  catch { toast("Copying isn’t available in this browser."); }
}
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const fileName = ext => "rosette-" + state.petals + "x" + state.layers + "." + ext;

$("svg").addEventListener("click", () => download(new Blob([svgFile()], { type: "image/svg+xml" }), fileName("svg")));
$("code").addEventListener("click", () => copy(svgFile(), "SVG code copied."));
$("share").addEventListener("click", () => { history.replaceState(null, "", toHash()); copy(location.href, "Link copied."); });
$("png").addEventListener("click", () => {
  const img = new Image(), url = URL.createObjectURL(new Blob([svgFile(2048)], { type: "image/svg+xml" }));
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 2048;
    canvas.getContext("2d").drawImage(img, 0, 0, 2048, 2048);
    URL.revokeObjectURL(url);
    canvas.toBlob(blob => blob ? download(blob, fileName("png")) : toast("The PNG couldn’t be made. Try the SVG."), "image/png");
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast("The PNG couldn’t be made. Try the SVG."); };
  img.src = url;
});

const pick = (lo, hi, step = 1) => Math.round((lo + Math.random() * (hi - lo)) / step) * step;
function randomize() {
  const petals = pick(4, 36), dense = petals > 18;
  morph({
    petals, layers: pick(3, dense ? 28 : 18), depth: pick(dense ? .05 : .18, dense ? .28 : .46, .01),
    twist: Math.random() < .5 ? 0 : pick(0, .6, .01), taper: Math.random() < .5 ? 0 : pick(0, .03, .001),
    ripple: Math.random() < .6 ? 0 : pick(.15, .6, .01), freq: pick(2, 5), weight: dense ? .45 : pick(.45, .9, .05), alpha: .85,
  });
  markPreset(); paintControls(); changed();
}
$("random").addEventListener("click", randomize);
addEventListener("keydown", e => {
  if (e.key.toLowerCase() !== "r" || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.matches("input:not([type=range]):not([type=checkbox]), textarea")) return;
  randomize();
});

// ---------- Start ----------

fromHash();
paintControls();
markPreset();
draw();
updateStat();
if (state.motion !== "still") requestAnimationFrame(tick);
addEventListener("hashchange", () => { fromHash(); paintControls(); markPreset(); draw(); updateStat(); });
