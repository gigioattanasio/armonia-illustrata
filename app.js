/* =========================================================================
 * Armonia Illustrata — interactive functional-harmony map for kids.
 * Standalone: no dependencies, no backend. Web Audio API for sound.
 * UI language: Italian. Code/comments: English.
 * ========================================================================= */

"use strict";

/* ------------------------------------------------------------------ *
 * Music theory data
 * ------------------------------------------------------------------ */

const NOTE_NAMES = ["Do", "Re♭", "Re", "Mi♭", "Mi", "Fa", "Fa♯", "Sol", "La♭", "La", "Si♭", "Si"];

const QUALITY_INTERVALS = { maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6] };
const QUALITY_LABEL = { maj: "", min: " m", dim: " dim" };

const FUNCTIONS = {
  T: { name: "Tonica", color: "#3d7dd8", desc: "casa e riposo" },
  S: { name: "Sottodominante", color: "#3f9b57", desc: "partenza e movimento" },
  D: { name: "Dominante", color: "#e0563f", desc: "tensione: vuole tornare a casa" },
};

/*
 * Transition tables: from degree index → possible next degrees.
 * w = 3 strong pull, 2 good option, 1 more adventurous.
 * "why" is shown in the hint bar when the move is made.
 *
 * Indices 0-6 are the diatonic degrees. Each mode also has `extras`
 * (guest chords: borrowed / modal colors) mapped to indices 7+.
 * Guests declare their own onward `transitions` and the diatonic
 * chords they like to be reached `from`.
 */
const MODES = {
  major: {
    label: "Maggiore",
    degrees: ["I", "ii", "iii", "IV", "V", "vi", "vii°"],
    offsets: [0, 2, 4, 5, 7, 9, 11],
    qualities: ["maj", "min", "min", "maj", "maj", "min", "dim"],
    functions: ["T", "S", "T", "S", "D", "T", "D"],
    transitions: {
      0: [
        { to: 3, w: 3, why: "Dalla Tonica alla Sottodominante: la musica si mette in cammino! 🚶" },
        { to: 4, w: 3, why: "Dritti alla Dominante: subito un po' di tensione! ⚡" },
        { to: 5, w: 2, why: "Il vi è il cugino malinconico della Tonica: stesso posto, colore diverso. 🌙" },
        { to: 1, w: 2, why: "Il ii prepara benissimo la strada verso la Dominante." },
        { to: 2, w: 1, why: "Il iii è una scelta delicata e sognante. ✨" },
      ],
      1: [
        { to: 4, w: 3, why: "ii → V: la coppia più famosa della musica! Preparazione perfetta. 🤝" },
        { to: 6, w: 2, why: "Il vii° è la Dominante travestita: tanta tensione in poco spazio." },
        { to: 3, w: 1, why: "Torni un passo indietro nella zona verde, per prendere la rincorsa." },
      ],
      2: [
        { to: 5, w: 3, why: "iii → vi: si scende dolcemente tra i colori della Tonica." },
        { to: 3, w: 2, why: "Dal sognante iii alla solida Sottodominante." },
        { to: 1, w: 1, why: "Verso il ii, per preparare una bella cadenza." },
      ],
      3: [
        { to: 4, w: 3, why: "IV → V: il movimento diventa tensione. Il finale si avvicina! 🎬" },
        { to: 0, w: 2, why: "IV → I: la cadenza plagale, dolce come un « Amen ». 🙏" },
        { to: 1, w: 2, why: "Resti in zona verde: dal IV al ii il passo è morbido." },
        { to: 6, w: 1, why: "Dal IV al vii°: tensione a sorpresa!" },
      ],
      4: [
        { to: 0, w: 3, why: "V → I: la tensione si scioglie. Bentornata a casa! 🏠" },
        { to: 5, w: 2, why: "Cadenza d'inganno! Tutti si aspettavano il I… e arriva il vi. 🎭" },
        { to: 3, w: 1, why: "Torni indietro alla Sottodominante: la tensione resta sospesa." },
      ],
      5: [
        { to: 1, w: 3, why: "vi → ii: inizia il giro più amato: vi–ii–V–I. 🔄" },
        { to: 3, w: 2, why: "Dal vi al IV: due mondi vicini che si danno la mano." },
        { to: 4, w: 2, why: "Dal vi dritti alla Dominante: si accende la tensione." },
        { to: 2, w: 1, why: "vi → iii: si resta tra i colori dolci della Tonica." },
      ],
      6: [
        { to: 0, w: 3, why: "vii° → I: la nota sensibile sale e trova casa. 🏠" },
        { to: 2, w: 1, why: "vii° → iii: una risoluzione insolita e raffinata." },
        { to: 4, w: 1, why: "Dal vii° al V: la tensione cambia solo vestito." },
      ],
    },
    extras: [
      {
        roman: "iv", offset: 5, quality: "min", fn: "S", slot: 0,
        why: "Hai preso in prestito il iv dal modo minore: il quadrato si scurisce. 🌗",
        transitions: [
          { to: 0, w: 3, why: "iv → I: la plagale scura che torna alla luce. Da film! 🎬" },
          { to: 4, w: 2, why: "iv → V: la tensione arriva da un colore più scuro." },
        ],
        from: [
          { from: 3, w: 2, why: "IV → iv: lo stesso accordo si scurisce un attimo prima di tornare a casa. 🌗" },
          { from: 0, w: 1, why: "I → iv: dal sole all'ombra in un solo passo." },
        ],
      },
      {
        roman: "♭III", offset: 3, quality: "maj", fn: "T", slot: 1,
        why: "♭III: un accordo epico preso in prestito dal minore. 🌋",
        transitions: [
          { to: 9, w: 2, why: "♭III → ♭VI: la scalinata epica continua…" },
          { to: 10, w: 2, why: "♭III → ♭VII: sapore rock, si punta al ritorno a casa. 🎸" },
          { to: 3, w: 1, why: "Dal mondo epico si rientra nella zona verde." },
        ],
        from: [
          { from: 0, w: 1, why: "I → ♭III: colpo di scena epico! 🌋" },
        ],
      },
      {
        roman: "♭VI", offset: 8, quality: "maj", fn: "T", slot: 2,
        why: "♭VI: la sorpresa luminosa arrivata dal mondo minore. ✨",
        transitions: [
          { to: 10, w: 3, why: "♭VI → ♭VII → I: la scalinata dei finali rock! 🎸" },
          { to: 4, w: 2, why: "♭VI → V: dalla sorpresa alla tensione classica." },
        ],
        from: [
          { from: 4, w: 1, why: "V → ♭VI: inganno doppio! Ancora più a sorpresa del solito vi. 🎭" },
        ],
      },
      {
        roman: "♭VII", offset: 10, quality: "maj", fn: "D", slot: 3,
        why: "♭VII: la porta sul retro (backdoor) per tornare a casa. 🚪",
        transitions: [
          { to: 0, w: 3, why: "♭VII → I: si rientra a casa dalla porta sul retro. 🚪" },
          { to: 3, w: 1, why: "♭VII → IV: si resta nel sapore rock." },
        ],
        from: [
          { from: 0, w: 1, why: "I → ♭VII: subito sapore rock. 🎸" },
        ],
      },
    ],
  },

  minor: {
    label: "Minore",
    degrees: ["i", "ii°", "III", "iv", "V", "VI", "VII"],
    offsets: [0, 2, 3, 5, 7, 8, 10],
    qualities: ["min", "dim", "maj", "min", "maj", "maj", "maj"],
    functions: ["T", "S", "T", "S", "D", "T", "D"],
    transitions: {
      0: [
        { to: 3, w: 3, why: "Dalla Tonica minore alla Sottodominante: il viaggio comincia. 🚶" },
        { to: 4, w: 3, why: "Dritti alla Dominante: tensione subito! ⚡" },
        { to: 5, w: 2, why: "Il VI è un raggio di luce nel modo minore. ☀️" },
        { to: 1, w: 2, why: "Il ii° prepara la Dominante con un brivido." },
        { to: 2, w: 1, why: "Il III è il parente maggiore: la stessa storia, più luminosa." },
      ],
      1: [
        { to: 4, w: 3, why: "ii° → V: preparazione da manuale, con un pizzico di mistero. 🤝" },
        { to: 6, w: 1, why: "Verso il VII: un'altra strada per la tensione." },
      ],
      2: [
        { to: 5, w: 2, why: "III → VI: si scivola tra i colori dolci." },
        { to: 3, w: 2, why: "Dal III alla Sottodominante: si torna in cammino." },
        { to: 6, w: 1, why: "III → VII: un passo antico, da ballata medievale. 🏰" },
      ],
      3: [
        { to: 4, w: 3, why: "iv → V: il momento più drammatico del modo minore! 🎬" },
        { to: 0, w: 2, why: "iv → i: cadenza plagale minore, dolce e malinconica." },
        { to: 1, w: 2, why: "Dal iv al ii°: la preparazione si fa più intensa." },
        { to: 5, w: 1, why: "iv → VI: una schiarita inattesa." },
      ],
      4: [
        { to: 0, w: 3, why: "V → i: la tensione si scioglie nella Tonica minore. 🏠" },
        { to: 5, w: 2, why: "Cadenza d'inganno! Invece di casa… arriva il VI. 🎭" },
        { to: 3, w: 1, why: "Torni alla Sottodominante: la tensione resta nell'aria." },
      ],
      5: [
        { to: 3, w: 2, why: "VI → iv: si riparte in cammino, mano nella mano." },
        { to: 1, w: 2, why: "VI → ii°: verso una preparazione piena di suspense." },
        { to: 4, w: 2, why: "Dal VI alla Dominante: la luce si fa tensione." },
        { to: 2, w: 1, why: "VI → III: tra i colori luminosi del minore." },
      ],
      6: [
        { to: 2, w: 3, why: "VII → III: come un piccolo arcobaleno verso il maggiore. 🌈" },
        { to: 0, w: 2, why: "VII → i: si torna a casa dalla porta antica." },
        { to: 4, w: 1, why: "VII → V: la tensione cambia colore." },
      ],
    },
    extras: [
      {
        roman: "IV", offset: 5, quality: "maj", fn: "S", slot: 0,
        why: "IV maggiore nel modo minore: il colore dorico, luminoso e antico. 🌿",
        transitions: [
          { to: 0, w: 2, why: "IV → i: ritorno dolce, dal sapore dorico." },
          { to: 4, w: 2, why: "IV → V: dalla luce dorica alla tensione." },
        ],
        from: [
          { from: 0, w: 1, why: "i → IV: una schiarita dorica. 🌿" },
        ],
      },
      {
        roman: "♭II", offset: 1, quality: "maj", fn: "S", slot: 1,
        why: "La napoletana: eleganza da grande opera. 🎭",
        transitions: [
          { to: 4, w: 3, why: "♭II → V: la napoletana corre dritta alla Dominante!" },
          { to: 0, w: 1, why: "♭II → i: ritorno a casa con un inchino." },
        ],
        from: [
          { from: 3, w: 2, why: "iv → ♭II: preparazione napoletana, da teatro d'opera. 🎭" },
        ],
      },
      {
        roman: "I✨", offset: 0, quality: "maj", fn: "T", slot: 2,
        why: "Terza di Piccardia: l'ultima parola diventa maggiore. La storia triste finisce col sole! ✨",
        transitions: [
          { to: 3, w: 1, why: "Dopo il finale a sorpresa… si può sempre ripartire!" },
        ],
        from: [
          { from: 4, w: 2, why: "V → I maggiore: finale di Piccardia! ✨" },
          { from: 3, w: 1, why: "iv → I maggiore: plagale con finale a sorpresa." },
        ],
      },
      {
        roman: "v", offset: 7, quality: "min", fn: "D", slot: 3,
        why: "v minore: la dominante gentile, senza spinta — sapore antico e modale. 🏰",
        transitions: [
          { to: 0, w: 2, why: "v → i: ritorno morbido, come una ballata antica. 🏰" },
          { to: 5, w: 2, why: "v → VI: si scivola nella luce." },
        ],
        from: [
          { from: 0, w: 1, why: "i → v: colore antico e modale. 🏰" },
        ],
      },
    ],
  },
};

/* Map layout: degree index → position + size in the 1000×650 viewBox. */
const NODE_LAYOUT = {
  0: { x: 500, y: 205, r: 62, primary: true },   // tonic
  3: { x: 180, y: 210, r: 55, primary: true },   // subdominant
  1: { x: 190, y: 405, r: 42, primary: false },
  4: { x: 820, y: 210, r: 55, primary: true },   // dominant
  6: { x: 812, y: 405, r: 42, primary: false },
  5: { x: 402, y: 408, r: 44, primary: false },
  2: { x: 598, y: 408, r: 44, primary: false },
};

/* Guest chords sit in a strip below the three zones. */
const GUEST_SLOTS = [
  { x: 230, y: 585 },
  { x: 430, y: 585 },
  { x: 630, y: 585 },
  { x: 830, y: 585 },
];
const GUEST_R = 36;

const ZONES = [
  { x: 30, y: 60, w: 315, h: 450, label: "SOTTODOMINANTE", cx: 187 },
  { x: 355, y: 60, w: 290, h: 450, label: "TONICA", cx: 500 },
  { x: 655, y: 60, w: 315, h: 450, label: "DOMINANTE", cx: 812 },
];

/* ------------------------------------------------------------------ *
 * State
 * ------------------------------------------------------------------ */

const state = {
  keyPc: 0,            // pitch class of the tonic (0 = Do)
  mode: "major",
  bpm: 84,
  seventh: false,      // add minor 7th on V
  explorer: false,     // show guest chords (borrowed / modal colors)
  path: [],            // sequence of degree indices (0-6 diatonic, 7+ guests)
  playing: false,
  stopRequested: false,
};

/* ------------------------------------------------------------------ *
 * Audio engine (Web Audio, soft synth-piano)
 * ------------------------------------------------------------------ */

let audioCtx = null;
let masterGain = null;

function ensureAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 6;
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.7;
    masterGain.connect(comp);
    comp.connect(audioCtx.destination);
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

/** Play one note: warm triangle pair + soft lowpass, ADSR envelope. */
function playNote(midi, when, dur, level) {
  const ctx = audioCtx;
  const freq = midiToFreq(midi);

  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = Math.min(freq * 6, 4500);
  filter.Q.value = 0.4;

  const oscA = ctx.createOscillator();
  oscA.type = "triangle";
  oscA.frequency.value = freq;
  const oscB = ctx.createOscillator();
  oscB.type = "triangle";
  oscB.frequency.value = freq;
  oscB.detune.value = 4; // slight chorus for warmth

  oscA.connect(filter);
  oscB.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);

  const attack = 0.015, decay = 0.25, sustain = level * 0.55, release = 0.35;
  const end = when + dur;
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(level, when + attack);
  gain.gain.exponentialRampToValueAtTime(Math.max(sustain, 0.001), when + attack + decay);
  gain.gain.setValueAtTime(Math.max(sustain, 0.001), Math.max(end - release, when + attack + decay));
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  oscA.start(when);
  oscB.start(when);
  oscA.stop(end + 0.05);
  oscB.stop(end + 0.05);
}

/** Play a whole chord (array of midi numbers) at an absolute ctx time. */
function playChordAt(midis, when, dur) {
  midis.forEach((m, i) => {
    const level = i === 0 ? 0.30 : 0.22; // bass slightly louder
    playNote(m, when, dur, level);
  });
}

/* ------------------------------------------------------------------ *
 * Chord construction
 * ------------------------------------------------------------------ */

function modeData() {
  return MODES[state.mode];
}

function totalDegrees() {
  return 7 + modeData().extras.length;
}

/** Unified accessor: diatonic degrees (0-6) and guests (7+). */
function degreeInfo(idx) {
  const md = modeData();
  if (idx < 7) {
    return {
      roman: md.degrees[idx],
      offset: md.offsets[idx],
      quality: md.qualities[idx],
      fn: md.functions[idx],
      guest: false,
    };
  }
  const ex = md.extras[idx - 7];
  return { roman: ex.roman, offset: ex.offset, quality: ex.quality, fn: ex.fn, guest: true, extra: ex };
}

function layoutFor(idx) {
  if (idx < 7) return NODE_LAYOUT[idx];
  const slot = GUEST_SLOTS[modeData().extras[idx - 7].slot];
  return { x: slot.x, y: slot.y, r: GUEST_R, primary: false };
}

/** A node is visible if diatonic, or explorer is on, or it is in the path. */
function isVisible(idx) {
  return idx < 7 || state.explorer || state.path.includes(idx);
}

function anyGuestVisible() {
  if (state.explorer) return true;
  return state.path.some((d) => d >= 7);
}

function chordRootPc(degIdx) {
  return (state.keyPc + degreeInfo(degIdx).offset) % 12;
}

function chordIntervals(degIdx) {
  const info = degreeInfo(degIdx);
  const intervals = QUALITY_INTERVALS[info.quality].slice();
  if (degIdx === 4 && state.seventh) intervals.push(10); // V7
  return intervals;
}

function chordPcs(degIdx) {
  const root = chordRootPc(degIdx);
  return chordIntervals(degIdx).map((iv) => (root + iv) % 12);
}

/** Voicing: bass root (octave 2) + close chord around octave 3/4. */
function chordMidis(degIdx) {
  const rootMidi = 48 + chordRootPc(degIdx); // C3..B3
  const chord = chordIntervals(degIdx).map((iv) => rootMidi + iv);
  return [rootMidi - 12, ...chord];
}

function chordLabel(degIdx) {
  const info = degreeInfo(degIdx);
  const name = NOTE_NAMES[chordRootPc(degIdx)];
  const seventh = degIdx === 4 && state.seventh ? "7" : "";
  return name + seventh + QUALITY_LABEL[info.quality];
}

function chordNotesText(degIdx) {
  return chordPcs(degIdx).map((pc) => NOTE_NAMES[pc]).join(" – ");
}

function chordDurSec() {
  return (60 / state.bpm) * 2; // each chord lasts two beats
}

/* ------------------------------------------------------------------ *
 * Transitions (diatonic + guests, merged)
 * ------------------------------------------------------------------ */

/** Every move listed from `fromDeg`, guests included (not filtered). */
function allTransitionsFrom(fromDeg) {
  const md = modeData();
  const list =
    fromDeg < 7
      ? (md.transitions[fromDeg] || []).slice()
      : (md.extras[fromDeg - 7].transitions || []).slice();
  md.extras.forEach((ex, i) => {
    (ex.from || []).forEach((f) => {
      if (f.from === fromDeg) list.push({ to: 7 + i, w: f.w, why: f.why });
    });
  });
  return list;
}

function currentSuggestions() {
  if (state.path.length === 0) return null;
  const last = state.path[state.path.length - 1];
  return allTransitionsFrom(last).filter((s) => isVisible(s.to));
}

function findTransition(fromDeg, toDeg) {
  return allTransitionsFrom(fromDeg).find((s) => s.to === toDeg) || null;
}

/* ------------------------------------------------------------------ *
 * SVG map rendering
 * ------------------------------------------------------------------ */

const svg = document.getElementById("map");
const zoneLayer = document.getElementById("zoneLayer");
const pathLayer = document.getElementById("pathLayer");
const hintLayer = document.getElementById("hintLayer");
const nodeLayer = document.getElementById("nodeLayer");

const SVG_NS = "http://www.w3.org/2000/svg";

function el(tag, attrs = {}) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

function renderZones() {
  zoneLayer.innerHTML = "";
  for (const z of ZONES) {
    zoneLayer.appendChild(el("rect", { x: z.x, y: z.y, width: z.w, height: z.h, rx: 26, class: "zone" }));
    const t = el("text", { x: z.cx, y: z.y + 34, class: "zone-label" });
    t.textContent = z.label;
    zoneLayer.appendChild(t);
  }
  if (anyGuestVisible()) {
    zoneLayer.appendChild(el("rect", { x: 30, y: 532, width: 940, height: 100, rx: 22, class: "zone guest-strip" }));
    const t = el("text", { x: 48, y: 558, class: "zone-label guest-label" });
    t.textContent = "OSPITI 🧭";
    zoneLayer.appendChild(t);
  }
}

function shapeFor(fn, layout) {
  const { x, y, r } = layout;
  if (fn === "T") return el("circle", { cx: x, cy: y, r, class: "shape" });
  if (fn === "S") {
    const s = r * 1.75;
    return el("rect", { x: x - s / 2, y: y - s / 2, width: s, height: s, rx: r * 0.28, class: "shape" });
  }
  // Dominant: triangle pointing up
  const h = r * 1.9;
  const w = r * 2.1;
  const pts = `${x},${y - h * 0.58} ${x + w / 2},${y + h * 0.45} ${x - w / 2},${y + h * 0.45}`;
  return el("polygon", { points: pts, class: "shape" });
}

function haloFor(fn, layout, color) {
  const { x, y } = layout;
  const hr = layout.r + 8;
  if (fn === "T") return el("circle", { cx: x, cy: y, r: hr, class: "halo", stroke: color });
  if (fn === "S") {
    const s = hr * 1.75;
    return el("rect", { x: x - s / 2, y: y - s / 2, width: s, height: s, rx: hr * 0.28, class: "halo", stroke: color });
  }
  const h = hr * 1.9;
  const w = hr * 2.1;
  const pts = `${x},${y - h * 0.58} ${x + w / 2},${y + h * 0.45} ${x - w / 2},${y + h * 0.45}`;
  return el("polygon", { points: pts, class: "halo", stroke: color });
}

const nodeEls = {}; // degIdx → <g>

function renderNodes() {
  nodeLayer.innerHTML = "";
  for (let deg = 0; deg < totalDegrees(); deg++) {
    const info = degreeInfo(deg);
    const layout = layoutFor(deg);
    const color = FUNCTIONS[info.fn].color;

    const cls = "node" + (info.guest ? " guest" : "") + (isVisible(deg) ? "" : " hidden");
    const g = el("g", { class: cls, "data-deg": deg });
    g.appendChild(haloFor(info.fn, layout, color));
    const shape = shapeFor(info.fn, layout);
    shape.setAttribute("fill", color);
    g.appendChild(shape);

    // Dominant triangles need labels pushed down a bit to sit in the shape.
    const dy = info.fn === "D" ? (info.guest ? 7 : 10) : 0;
    const degText = el("text", {
      x: layout.x, y: layout.y - 2 + dy,
      class: "degree" + (layout.primary ? "" : " small"),
    });
    degText.textContent = info.roman;
    const nameText = el("text", { x: layout.x, y: layout.y + (info.guest ? 16 : 20) + dy, class: "chord-name" });
    nameText.textContent = chordLabel(deg);

    g.appendChild(degText);
    g.appendChild(nameText);
    g.addEventListener("click", () => onChordTapped(deg));
    nodeLayer.appendChild(g);
    nodeEls[deg] = g;
  }
}

/* Edge point on the boundary of a node, toward a direction (approximate). */
function edgePoint(fromDeg, toDeg, atFrom) {
  const a = layoutFor(fromDeg);
  const b = layoutFor(toDeg);
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  if (atFrom) return { x: a.x + ux * (a.r + 10), y: a.y + uy * (a.r + 10) };
  return { x: b.x - ux * (b.r + 16), y: b.y - uy * (b.r + 16) };
}

function arrowPath(fromDeg, toDeg, curveOffset) {
  if (fromDeg === toDeg) {
    // Self-loop above the node.
    const n = layoutFor(fromDeg);
    const r = n.r + 10;
    return {
      d: `M ${n.x - 18} ${n.y - r} C ${n.x - 60} ${n.y - r - 70}, ${n.x + 60} ${n.y - r - 70}, ${n.x + 18} ${n.y - r}`,
      mid: { x: n.x, y: n.y - r - 52 },
    };
  }
  const p1 = edgePoint(fromDeg, toDeg, true);
  const p2 = edgePoint(fromDeg, toDeg, false);
  const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len; // normal
  const cx = mx + nx * curveOffset, cy = my + ny * curveOffset;
  // Quadratic midpoint at t = 0.5
  const mid = { x: 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x, y: 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y };
  return { d: `M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`, mid };
}

function drawPath() {
  pathLayer.innerHTML = "";
  const pairCount = {}; // "a>b" → times drawn, to fan out repeated arrows.
  // The curve normal follows the travel direction, so a fixed positive offset
  // automatically puts A→B and B→A on opposite sides of the line.
  for (let i = 0; i < state.path.length - 1; i++) {
    const a = state.path[i], b = state.path[i + 1];
    const key = `${a}>${b}`;
    const n = pairCount[key] || 0;
    pairCount[key] = n + 1;
    const offset = 22 + n * 18;
    const { d, mid } = arrowPath(a, b, offset);

    pathLayer.appendChild(el("path", { d, class: "path-arrow", "marker-end": "url(#arrowHead)" }));

    const badge = el("g", { class: "path-badge" });
    badge.appendChild(el("circle", { cx: mid.x, cy: mid.y, r: 11 }));
    const t = el("text", { x: mid.x, y: mid.y + 4.5 });
    t.textContent = i + 1;
    badge.appendChild(t);
    pathLayer.appendChild(badge);
  }
}

/* ------------------------------------------------------------------ *
 * Suggestions + hints
 * ------------------------------------------------------------------ */

const hintText = document.getElementById("hintText");
const chordNotes = document.getElementById("chordNotes");

function updateSuggestions() {
  hintLayer.innerHTML = "";
  for (let deg = 0; deg < totalDegrees(); deg++) {
    nodeEls[deg].classList.remove("suggested", "w1", "w2", "w3", "active");
  }

  if (state.path.length === 0) {
    // Suggest starting home.
    nodeEls[0].classList.add("suggested", "w3");
    return;
  }

  const last = state.path[state.path.length - 1];
  nodeEls[last].classList.add("active");

  for (const s of currentSuggestions()) {
    nodeEls[s.to].classList.add("suggested", `w${s.w}`);
    if (s.w === 3 && s.to !== last) {
      const { d } = arrowPath(last, s.to, 34);
      hintLayer.appendChild(el("path", { d, class: "hint-arrow", "marker-end": "url(#arrowHeadHint)" }));
    }
  }
}

function updateHint(prevDeg, deg) {
  const info = degreeInfo(deg);
  const fn = FUNCTIONS[info.fn];

  let msg = "";
  if (prevDeg === null) {
    msg = info.guest
      ? info.extra.why
      : `Sei partita da <b>${chordLabel(deg)}</b> (${info.roman}), ${fn.name}: ${fn.desc}. Ora segui le forme che brillano! ✨`;
  } else if (prevDeg === deg) {
    msg = `Hai ripetuto <b>${chordLabel(deg)}</b>: insistere su un accordo crea attesa… 🥁`;
  } else {
    const t = findTransition(prevDeg, deg);
    if (t) {
      msg = t.why;
    } else if (info.guest) {
      msg = info.extra.why;
    } else {
      msg = `Mossa libera verso <b>${chordLabel(deg)}</b> (${info.roman})! Le regole sono consigli: se ti piace come suona, va benissimo. 🎨`;
    }
  }
  hintText.innerHTML = msg;
  chordNotes.textContent = `${info.roman} = ${chordLabel(deg)}: ${chordNotesText(deg)}`;
}

/* ------------------------------------------------------------------ *
 * Path chips (bottom strip)
 * ------------------------------------------------------------------ */

const pathChips = document.getElementById("pathChips");

function renderChips(highlightIdx = -1) {
  pathChips.innerHTML = "";
  if (state.path.length === 0) {
    const s = document.createElement("span");
    s.className = "path-empty";
    s.textContent = "Il tuo percorso apparirà qui…";
    pathChips.appendChild(s);
    return;
  }
  state.path.forEach((deg, i) => {
    if (i > 0) {
      const sep = document.createElement("span");
      sep.className = "chip-sep";
      sep.textContent = "→";
      pathChips.appendChild(sep);
    }
    const info = degreeInfo(deg);
    const chip = document.createElement("span");
    chip.className = "chip" + (i === highlightIdx ? " now" : "");
    chip.style.background = FUNCTIONS[info.fn].color;
    chip.innerHTML = `<span class="chip-n">${i + 1}</span> ${chordLabel(deg)} (${info.roman})`;
    pathChips.appendChild(chip);
  });
}

/* ------------------------------------------------------------------ *
 * Interaction
 * ------------------------------------------------------------------ */

function onChordTapped(deg) {
  if (state.playing) return;
  ensureAudio();
  const prev = state.path.length ? state.path[state.path.length - 1] : null;
  state.path.push(deg);

  playChordAt(chordMidis(deg), audioCtx.currentTime + 0.02, chordDurSec());

  drawPath();
  updateSuggestions();
  updateHint(prev, deg);
  renderChips();
}

function undo() {
  if (state.playing || state.path.length === 0) return;
  const removed = state.path.pop();
  // A guest kept visible only by its path membership disappears again.
  if (removed >= 7 && !state.explorer && !state.path.includes(removed)) {
    renderZones();
    renderNodes();
  }
  drawPath();
  updateSuggestions();
  renderChips();
  if (state.path.length) {
    const last = state.path[state.path.length - 1];
    hintText.innerHTML = `Sei tornata su <b>${chordLabel(last)}</b>. Dove andiamo adesso?`;
    chordNotes.textContent = "";
  } else {
    resetHint();
  }
}

function clearPath() {
  if (state.playing) return;
  const hadGuests = state.path.some((d) => d >= 7);
  state.path = [];
  if (hadGuests && !state.explorer) {
    renderZones();
    renderNodes();
  }
  drawPath();
  updateSuggestions();
  renderChips();
  resetHint();
}

function resetHint() {
  hintText.innerHTML = "Parti dalla <b>Tonica</b>: è casa! Tocca il cerchio grande al centro. 🏠";
  chordNotes.textContent = "";
}

function surprise() {
  if (state.playing) return;
  let pool;
  if (state.path.length === 0) {
    pool = [{ to: 0, w: 3 }];
  } else {
    pool = currentSuggestions();
  }
  if (!pool || pool.length === 0) return;
  // Weighted random pick.
  const total = pool.reduce((acc, s) => acc + s.w, 0);
  let roll = Math.random() * total;
  let pick = pool[0];
  for (const s of pool) {
    roll -= s.w;
    if (roll <= 0) { pick = s; break; }
  }
  onChordTapped(pick.to);
}

/* ------------------------------------------------------------------ *
 * Playback of the whole path
 * ------------------------------------------------------------------ */

const btnPlay = document.getElementById("btnPlay");
const btnStop = document.getElementById("btnStop");
const loopToggle = document.getElementById("loopToggle");

async function playPath() {
  if (state.playing || state.path.length === 0) return;
  ensureAudio();
  state.playing = true;
  state.stopRequested = false;
  btnPlay.disabled = true;
  btnStop.disabled = false;

  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

  do {
    const dur = chordDurSec();
    for (let i = 0; i < state.path.length; i++) {
      if (state.stopRequested) break;
      const deg = state.path[i];
      playChordAt(chordMidis(deg), audioCtx.currentTime + 0.03, dur);
      renderChips(i);
      nodeEls[deg].classList.add("playing-now");
      chordNotes.textContent = `${degreeInfo(deg).roman} = ${chordLabel(deg)}`;
      await sleep(dur * 1000);
      nodeEls[deg].classList.remove("playing-now");
    }
  } while (loopToggle.checked && !state.stopRequested);

  state.playing = false;
  btnPlay.disabled = false;
  btnStop.disabled = true;
  renderChips();
  updateSuggestions();
}

function stopPlayback() {
  state.stopRequested = true;
}

/* ------------------------------------------------------------------ *
 * Controls wiring
 * ------------------------------------------------------------------ */

const keySelect = document.getElementById("keySelect");
const modeToggle = document.getElementById("modeToggle");
const bpmSlider = document.getElementById("bpmSlider");
const bpmLabel = document.getElementById("bpmLabel");
const seventhToggle = document.getElementById("seventhToggle");
const explorerToggle = document.getElementById("explorerToggle");

function populateKeys() {
  keySelect.innerHTML = "";
  NOTE_NAMES.forEach((name, pc) => {
    const opt = document.createElement("option");
    opt.value = pc;
    opt.textContent = name;
    keySelect.appendChild(opt);
  });
  keySelect.value = state.keyPc;
}

function refreshAll() {
  renderZones();
  renderNodes();
  drawPath();
  updateSuggestions();
  renderChips();
  // Refresh the hint so it never talks about the previous key/mode.
  if (state.path.length) {
    const last = state.path[state.path.length - 1];
    const md = modeData();
    hintText.innerHTML = `Ora sei su <b>${chordLabel(last)}</b> (${degreeInfo(last).roman}) in ${NOTE_NAMES[state.keyPc]} ${md.label.toLowerCase()}. Segui le forme che brillano! ✨`;
    chordNotes.textContent = `${degreeInfo(last).roman} = ${chordLabel(last)}: ${chordNotesText(last)}`;
  } else {
    resetHint();
  }
}

keySelect.addEventListener("change", () => {
  state.keyPc = parseInt(keySelect.value, 10);
  refreshAll();
});

modeToggle.querySelectorAll("button").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (state.playing) return;
    state.mode = btn.dataset.mode;
    modeToggle.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
    // Degrees keep the same positions/functions across modes, so the path stays valid.
    refreshAll();
  });
});

bpmSlider.addEventListener("input", () => {
  state.bpm = parseInt(bpmSlider.value, 10);
  bpmLabel.textContent = state.bpm;
});

seventhToggle.addEventListener("change", () => {
  state.seventh = seventhToggle.checked;
  refreshAll();
});

explorerToggle.addEventListener("change", () => {
  state.explorer = explorerToggle.checked;
  refreshAll();
  if (state.explorer && state.path.length === 0) {
    hintText.innerHTML = "Benvenuta tra gli <b>ospiti</b> 🧭: accordi presi in prestito da altri mondi. Toccali per scoprire il loro colore!";
  }
});

document.getElementById("btnUndo").addEventListener("click", undo);
document.getElementById("btnClear").addEventListener("click", clearPath);
document.getElementById("btnSurprise").addEventListener("click", surprise);
btnPlay.addEventListener("click", playPath);
btnStop.addEventListener("click", stopPlayback);

/* ------------------------------------------------------------------ *
 * Boot
 * ------------------------------------------------------------------ */

populateKeys();
refreshAll();
