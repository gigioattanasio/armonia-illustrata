/* =========================================================================
 * Armonia Illustrata v2 — Circle of Fifths + Proximity/"Magic Glue" engine.
 * No hardcoded transition tables: every suggestion is computed from shared
 * notes between the current chord and each of the other 35 chords in the
 * universe (12 roots x 3 qualities: major, minor, dominant7).
 * Standalone, no dependencies. UI language: Italian. Code/comments: English.
 * ========================================================================= */

"use strict";

/* ------------------------------------------------------------------ *
 * Music theory data
 * ------------------------------------------------------------------ */

const NOTE_NAMES = ["Do", "Re♭", "Re", "Mi♭", "Mi", "Fa", "Fa♯", "Sol", "La♭", "La", "Si♭", "Si"];

const QUALITY_INTERVALS = { maj: [0, 4, 7], min: [0, 3, 7], dom7: [0, 4, 7, 10] };
const QUALITY_LABEL = { maj: "", min: " m", dom7: "7" };
const QUALITY_COLOR = { maj: "#ef5da8", min: "#4fb3e8", dom7: "#f2b134" };
const QUALITIES = ["dom7", "maj", "min"]; // outer to inner ring order

/* Role of an interval within its own chord — used to rank how "friendly"
 * a shared note is (root is friendliest, then fifth, then third, then
 * seventh), matching the book's own stated hierarchy. */
function roleOfInterval(iv) {
  if (iv === 0) return "radice";
  if (iv === 7) return "quinta";
  if (iv === 3 || iv === 4) return "terza";
  if (iv === 10) return "settima";
  return null;
}
const ROLE_PRIORITY = { radice: 0, quinta: 1, terza: 2, settima: 3 };

/* Circle of fifths order: each next root is the fifth of the previous. */
const FIFTHS_ORDER = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];

/* ------------------------------------------------------------------ *
 * Chord helpers
 * ------------------------------------------------------------------ */

function chordId(rootPc, quality) {
  return `${rootPc}-${quality}`;
}
function parseId(id) {
  const [rootPc, quality] = id.split("-");
  return { rootPc: parseInt(rootPc, 10), quality };
}
function chordPcs(rootPc, quality) {
  return QUALITY_INTERVALS[quality].map((iv) => (rootPc + iv) % 12);
}
function chordLabel(rootPc, quality) {
  return NOTE_NAMES[rootPc] + QUALITY_LABEL[quality];
}
function chordMidis(rootPc, quality) {
  const rootMidi = 48 + rootPc; // C3..B3
  const chord = QUALITY_INTERVALS[quality].map((iv) => rootMidi + iv);
  return [rootMidi - 12, ...chord];
}

/** How many notes (and which) chord B shares with chord A, plus the
 *  friendliest role those shared notes play inside chord B. Pure function
 *  of the two chords — no lookup table, works for any pair in the universe. */
function sharedInfo(a, b) {
  const notesA = new Set(chordPcs(a.rootPc, a.quality));
  const shared = [];
  for (const iv of QUALITY_INTERVALS[b.quality]) {
    const pc = (b.rootPc + iv) % 12;
    if (notesA.has(pc)) shared.push({ pc, role: roleOfInterval(iv) });
  }
  shared.sort((x, y) => ROLE_PRIORITY[x.role] - ROLE_PRIORITY[y.role]);
  return { count: shared.length, notes: shared.map((s) => s.pc), bestRole: shared.length ? shared[0].role : null };
}

function tierOf(current, candidateId, info) {
  if (chordId(current.rootPc, current.quality) === candidateId) return "self";
  if (info.count >= 2) return "strong";
  if (info.count === 1 && info.bestRole === "radice") return "medium";
  if (info.count === 1) return "light";
  return "none";
}
const TIER_WEIGHT = { strong: 3, medium: 2, light: 1, none: 0 };

/* ------------------------------------------------------------------ *
 * Layout: 12 roots by fifths (angular position) x 3 concentric rings.
 * ------------------------------------------------------------------ */

const CENTER = { x: 450, y: 450 };
const RING_RADIUS = { dom7: 290, maj: 210, min: 130 };
const NODE_RADIUS = { dom7: 22, maj: 30, min: 22 };

function layoutFor(rootPc, quality) {
  const i = FIFTHS_ORDER.indexOf(rootPc);
  const angle = ((-90 + i * 30) * Math.PI) / 180;
  const r = RING_RADIUS[quality];
  return { x: CENTER.x + r * Math.cos(angle), y: CENTER.y + r * Math.sin(angle), r: NODE_RADIUS[quality] };
}
function layoutForId(id) {
  const { rootPc, quality } = parseId(id);
  return layoutFor(rootPc, quality);
}

/* ------------------------------------------------------------------ *
 * State
 * ------------------------------------------------------------------ */

const state = {
  bpm: 84,
  showNotes: false,
  path: [], // array of chord ids
  playing: false,
  stopRequested: false,
};

/* ------------------------------------------------------------------ *
 * Audio engine (Web Audio, soft synth-piano — same voice as v1)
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
  oscB.detune.value = 4;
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
function playChordAt(midis, when, dur) {
  midis.forEach((m, i) => playNote(m, when, dur, i === 0 ? 0.3 : 0.22));
}
function chordDurSec() {
  return (60 / state.bpm) * 2;
}

/* ------------------------------------------------------------------ *
 * SVG rendering
 * ------------------------------------------------------------------ */

const ringLayer = document.getElementById("ringLayer");
const pathLayer = document.getElementById("pathLayer");
const nodeLayer = document.getElementById("nodeLayer");
const SVG_NS = "http://www.w3.org/2000/svg";

function el(tag, attrs = {}) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

function renderRings() {
  ringLayer.innerHTML = "";
  for (const q of QUALITIES) {
    ringLayer.appendChild(el("circle", { cx: CENTER.x, cy: CENTER.y, r: RING_RADIUS[q], class: "ring" }));
  }
}

const nodeEls = {}; // id -> <g>

function renderNodes() {
  nodeLayer.innerHTML = "";
  for (const rootPc of FIFTHS_ORDER) {
    for (const quality of QUALITIES) {
      const id = chordId(rootPc, quality);
      const layout = layoutFor(rootPc, quality);
      const color = QUALITY_COLOR[quality];

      const g = el("g", { class: "node", "data-id": id });
      g.appendChild(el("circle", { cx: layout.x, cy: layout.y, r: layout.r + 7, class: "halo", stroke: color }));
      g.appendChild(el("circle", { cx: layout.x, cy: layout.y, r: layout.r, class: "shape", fill: color }));

      const nameText = el("text", {
        x: layout.x, y: layout.y + (state.showNotes ? -2 : 5),
        class: "chord-name" + (quality === "maj" ? "" : " small"),
      });
      nameText.textContent = chordLabel(rootPc, quality);
      g.appendChild(nameText);

      if (state.showNotes) {
        const notesText = el("text", { x: layout.x, y: layout.y + 12, class: "note-spelling" });
        notesText.textContent = chordPcs(rootPc, quality).map((pc) => NOTE_NAMES[pc]).join(" ");
        g.appendChild(notesText);
      }

      g.addEventListener("click", () => onChordTapped(id));
      nodeLayer.appendChild(g);
      nodeEls[id] = g;
    }
  }
}

function edgePoint(fromId, toId, atFrom) {
  const a = layoutForId(fromId);
  const b = layoutForId(toId);
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  if (atFrom) return { x: a.x + ux * (a.r + 8), y: a.y + uy * (a.r + 8) };
  return { x: b.x - ux * (b.r + 14), y: b.y - uy * (b.r + 14) };
}
function arrowPath(fromId, toId, curveOffset) {
  if (fromId === toId) {
    const n = layoutForId(fromId);
    const r = n.r + 8;
    return {
      d: `M ${n.x - 16} ${n.y - r} C ${n.x - 55} ${n.y - r - 60}, ${n.x + 55} ${n.y - r - 60}, ${n.x + 16} ${n.y - r}`,
      mid: { x: n.x, y: n.y - r - 46 },
    };
  }
  const p1 = edgePoint(fromId, toId, true);
  const p2 = edgePoint(fromId, toId, false);
  const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const cx = mx + nx * curveOffset, cy = my + ny * curveOffset;
  const mid = { x: 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x, y: 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y };
  return { d: `M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`, mid };
}

function drawPath() {
  pathLayer.innerHTML = "";
  const pairCount = {};
  for (let i = 0; i < state.path.length - 1; i++) {
    const a = state.path[i], b = state.path[i + 1];
    const key = `${a}>${b}`;
    const n = pairCount[key] || 0;
    pairCount[key] = n + 1;
    const offset = 18 + n * 14;
    const { d, mid } = arrowPath(a, b, offset);
    pathLayer.appendChild(el("path", { d, class: "path-arrow", "marker-end": "url(#arrowHead)" }));
    const badge = el("g", { class: "path-badge" });
    badge.appendChild(el("circle", { cx: mid.x, cy: mid.y, r: 10 }));
    const t = el("text", { x: mid.x, y: mid.y + 4 });
    t.textContent = i + 1;
    badge.appendChild(t);
    pathLayer.appendChild(badge);
  }
}

/* ------------------------------------------------------------------ *
 * Suggestions (computed live) + hints
 * ------------------------------------------------------------------ */

const hintText = document.getElementById("hintText");

function currentChordObj() {
  if (!state.path.length) return null;
  return parseId(state.path[state.path.length - 1]);
}

/** Recompute, for the current chord, the tier of every other chord. */
function allTiers(current) {
  const result = [];
  for (const rootPc of FIFTHS_ORDER) {
    for (const quality of QUALITIES) {
      const id = chordId(rootPc, quality);
      const info = sharedInfo(current, { rootPc, quality });
      result.push({ id, info, tier: tierOf(current, id, info) });
    }
  }
  return result;
}

function updateSuggestions() {
  for (const id in nodeEls) {
    nodeEls[id].classList.remove("tier-strong", "tier-medium", "tier-light", "active");
  }
  const current = currentChordObj();
  if (!current) return;

  const currentId = chordId(current.rootPc, current.quality);
  nodeEls[currentId].classList.add("active");

  for (const { id, tier } of allTiers(current)) {
    if (tier === "strong" || tier === "medium" || tier === "light") {
      nodeEls[id].classList.add(`tier-${tier}`);
    }
  }
}

function describeRelation(current, candidate, info) {
  const a = chordLabel(current.rootPc, current.quality);
  const b = chordLabel(candidate.rootPc, candidate.quality);
  if (info.count === 0) return `${b} non condivide note con ${a}: una mossa più libera e a sorpresa. 🎨`;
  const noteNames = info.notes.map((pc) => NOTE_NAMES[pc]).join(" e ");
  if (info.count >= 2) return `${a} e ${b} condividono ${info.count} note (${noteNames}) — sono vicini, la Magic Glue li tiene insieme benissimo! ✨`;
  if (info.bestRole === "radice") return `${a} e ${b} condividono la nota ${noteNames}, che in ${b} è la radice — legame abbastanza forte.`;
  return `${a} e ${b} condividono solo la nota ${noteNames} (la ${info.bestRole} di ${b}) — legame più leggero, ma se la melodia passa per quella nota funziona comunque. 🎵`;
}

/* ------------------------------------------------------------------ *
 * Path chips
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
  state.path.forEach((id, i) => {
    if (i > 0) {
      const sep = document.createElement("span");
      sep.className = "chip-sep";
      sep.textContent = "→";
      pathChips.appendChild(sep);
    }
    const { rootPc, quality } = parseId(id);
    const chip = document.createElement("span");
    chip.className = "chip" + (i === highlightIdx ? " now" : "");
    chip.style.background = QUALITY_COLOR[quality];
    chip.innerHTML = `<span class="chip-n">${i + 1}</span> ${chordLabel(rootPc, quality)}`;
    pathChips.appendChild(chip);
  });
}

/* ------------------------------------------------------------------ *
 * Interaction
 * ------------------------------------------------------------------ */

function onChordTapped(id) {
  if (state.playing) return;
  ensureAudio();
  const prev = currentChordObj();
  const { rootPc, quality } = parseId(id);

  playChordAt(chordMidis(rootPc, quality), audioCtx.currentTime + 0.02, chordDurSec());

  state.path.push(id);
  drawPath();
  updateSuggestions();
  renderChips();

  if (!prev) {
    hintText.innerHTML = `Hai iniziato con <b>${chordLabel(rootPc, quality)}</b>. Guarda quali cerchi si illuminano — condividono note con lui! ✨`;
  } else {
    const info = sharedInfo(prev, { rootPc, quality });
    hintText.innerHTML = describeRelation(prev, { rootPc, quality }, info);
  }
}

function undo() {
  if (state.playing || state.path.length === 0) return;
  state.path.pop();
  drawPath();
  updateSuggestions();
  renderChips();
  const current = currentChordObj();
  if (current) {
    hintText.innerHTML = `Sei tornata su <b>${chordLabel(current.rootPc, current.quality)}</b>. Dove andiamo adesso?`;
  } else {
    resetHint();
  }
}

function clearPath() {
  if (state.playing) return;
  state.path = [];
  drawPath();
  updateSuggestions();
  renderChips();
  resetHint();
}

function resetHint() {
  hintText.innerHTML = "Tocca un cerchio per cominciare! Il colore dice che tipo di accordo è.";
}

function surprise() {
  if (state.playing) return;
  const current = currentChordObj();
  if (!current) {
    onChordTapped(chordId(0, "maj")); // start on C major
    return;
  }
  const pool = allTiers(current).filter((t) => TIER_WEIGHT[t.tier] > 0);
  if (!pool.length) return;
  const total = pool.reduce((acc, t) => acc + TIER_WEIGHT[t.tier], 0);
  let roll = Math.random() * total;
  let pick = pool[0];
  for (const t of pool) {
    roll -= TIER_WEIGHT[t.tier];
    if (roll <= 0) { pick = t; break; }
  }
  onChordTapped(pick.id);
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
      const id = state.path[i];
      const { rootPc, quality } = parseId(id);
      playChordAt(chordMidis(rootPc, quality), audioCtx.currentTime + 0.03, dur);
      renderChips(i);
      nodeEls[id].classList.add("playing-now");
      hintText.innerHTML = `${chordLabel(rootPc, quality)}`;
      await sleep(dur * 1000);
      nodeEls[id].classList.remove("playing-now");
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

const bpmSlider = document.getElementById("bpmSlider");
const bpmLabel = document.getElementById("bpmLabel");
const notesToggle = document.getElementById("notesToggle");

bpmSlider.addEventListener("input", () => {
  state.bpm = parseInt(bpmSlider.value, 10);
  bpmLabel.textContent = state.bpm;
});

notesToggle.addEventListener("change", () => {
  state.showNotes = notesToggle.checked;
  renderNodes();
  updateSuggestions();
});

document.getElementById("btnUndo").addEventListener("click", undo);
document.getElementById("btnClear").addEventListener("click", clearPath);
document.getElementById("btnSurprise").addEventListener("click", surprise);
btnPlay.addEventListener("click", playPath);
btnStop.addEventListener("click", stopPlayback);

/* ------------------------------------------------------------------ *
 * Boot
 * ------------------------------------------------------------------ */

renderRings();
renderNodes();
drawPath();
renderChips();
resetHint();
