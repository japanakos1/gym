'use strict';
/* SKILLKIT · Γυμναστήριο PRO
   Θερμίδες, θρεπτικά συστατικά (barcode μέσω Open Food Facts), στόχοι πρωτεΐνης,
   εβδομαδιαίο πρόγραμμα προπόνησης και σύγκριση με προηγούμενες μέρες.
   Τα δεδομένα αποθηκεύονται στον διακομιστή ανά μέλος (gym/api.php). */

const GYM = (typeof window !== 'undefined' && window.GYM) || { api: '', csrf: '' };
const DAYS = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
const MEALS = [['breakfast', 'Πρωινό'], ['lunch', 'Μεσημεριανό'], ['dinner', 'Βραδινό'], ['snack', 'Σνακ']];
const ACTIVITY = [
  [1.2, 'Καθιστική (γραφείο, σχεδόν καθόλου άσκηση)'],
  [1.375, 'Ελαφριά (άσκηση 1–3 μέρες/εβδομάδα)'],
  [1.55, 'Μέτρια (άσκηση 3–5 μέρες/εβδομάδα)'],
  [1.725, 'Έντονη (άσκηση 6–7 μέρες/εβδομάδα)'],
  [1.9, 'Πολύ έντονη (σωματική δουλειά + προπόνηση)'],
];
const GOALS = [['lose', 'Αδυνάτισμα'], ['maintain', 'Διατήρηση βάρους'], ['gain', 'Αύξηση μυϊκής μάζας']];
const TABS = [['today', 'Σήμερα'], ['goals', 'Στόχοι'], ['library', 'Ασκήσεις'], ['plan', 'Πρόγραμμα'], ['progress', 'Πρόοδος']];
const PROTEIN_PER_KG = { lose: 2.0, maintain: 1.6, gain: 1.8 };   // g πρωτεΐνης ανά kg σώματος
const RATE_RANGE = { lose: [0.25, 1], gain: [0.25, 0.5], maintain: [0, 0] }; // kg/εβδομάδα
const KCAL_PER_KG = 7700;   // θερμίδες ανά kg λίπους (προσέγγιση)
const MET_STRENGTH = 5;     // MET για προπόνηση δύναμης (εκτίμηση καύσης)
const NUT = ['kcal', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'satfat', 'sodium'];
const GUIDE = {
  fiber: { label: 'Φυτικές ίνες', unit: 'g', min: 25, hint: 'Στόχος ≥ 25 g/ημέρα' },
  sodium: { label: 'Νάτριο', unit: 'mg', max: 2000, hint: 'Όριο ≈ 2.000 mg (≈ 5 g αλάτι)' },
  satfat: { label: 'Κορεσμένα λιπαρά', unit: 'g', max: 22, hint: 'Όριο ≈ 22 g (≈ 10% των θερμίδων)' },
  sugar: { label: 'Σάκχαρα', unit: 'g', max: 50, hint: 'Όριο ≈ 50 g (WHO, ελεύθερα σάκχαρα)' },
};

/* ---------- Βοηθητικά ---------- */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const num = (v, d = 0) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : d; };
const round1 = v => Math.round(v * 10) / 10;
const pad = n => String(n).padStart(2, '0');
const norm = s => String(s || '').trim().toLowerCase();
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
function ymd(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function parseYmd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function addDays(s, n) { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
function weekdayOf(s) { return parseYmd(s).getDay(); }
function fmtDate(s) { const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function servingGrams(s) { const m = String(s || '').match(/(\d+(?:[.,]\d+)?)\s*g\b/i); return m ? num(m[1]) : 0; }

function emptyState() {
  return {
    v: 1,
    profile: { sex: 'm', age: 35, height: 178, weight: 80, activity: 1.55, goal: 'maintain', targetWeight: null, rate: 0.5 },
    weights: {}, water: {}, food: {}, recent: [], plan: {}, workouts: {}, customEx: [],
  };
}
function normalize(s) {
  const e = emptyState();
  if (!s || typeof s !== 'object') return e;
  return Object.assign(e, s, { profile: Object.assign(e.profile, s.profile || {}) });
}

/* ---------- Υπολογισμοί στόχων ---------- */
function bmr(p) { return 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161); } // Mifflin-St Jeor

function targets(p) {
  const b = bmr(p), tdee = b * p.activity;
  const range = RATE_RANGE[p.goal] || [0, 0];
  const rate = p.goal === 'maintain' ? 0 : clamp(num(p.rate, 0.5), range[0], range[1]);
  const adj = p.goal === 'lose' ? -rate * KCAL_PER_KG / 7 : p.goal === 'gain' ? rate * KCAL_PER_KG / 7 : 0;
  const floor = p.sex === 'm' ? 1500 : 1200;
  let kcal = Math.round(tdee + adj);
  const floored = kcal < floor;
  if (floored) kcal = floor;
  const realAdj = Math.round(kcal - tdee);   // πραγματική διαφορά από τη δαπάνη, μετά το όριο ασφαλείας
  const protein = Math.round(p.weight * PROTEIN_PER_KG[p.goal]);
  const fat = Math.round(kcal * 0.27 / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const water = Math.round(p.weight * 35);
  let weeks = null, eta = null, warn = null;
  if (p.goal !== 'maintain' && p.targetWeight) {
    const diff = p.targetWeight - p.weight;
    const wrongWay = (p.goal === 'lose' && diff > 0) || (p.goal === 'gain' && diff < 0);
    if (wrongWay) warn = 'Το επιθυμητό βάρος δεν συμφωνεί με τον στόχο σου (αδυνάτισμα ή αύξηση).';
    else if (diff !== 0 && rate > 0) {
      weeks = Math.abs(diff) / rate;
      eta = addDays(ymd(), Math.round(weeks * 7));
    }
  }
  if (floored) {
    const extra = `Η θερμιδική βάση ανέβηκε στο ελάχιστο ασφαλείας (${floor} kcal). Για μεγαλύτερο έλλειμμα συμβουλέψου γιατρό ή διαιτολόγο.`;
    warn = warn ? warn + ' ' + extra : extra;
  }
  return { bmr: Math.round(b), tdee: Math.round(tdee), kcal, protein, fat, carbs, water, weeks, eta, warn, adj: realAdj };
}

/* ---------- Θρεπτικά ---------- */
function entryTotals(e) {
  const f = num(e.grams) / 100, o = {};
  NUT.forEach(k => { o[k] = num(e.per100 && e.per100[k]) * f; });
  return o;
}
function sumTotals(list) {
  const o = {}; NUT.forEach(k => { o[k] = 0; });
  (list || []).forEach(e => { const t = entryTotals(e); NUT.forEach(k => { o[k] += t[k]; }); });
  return o;
}
function guideStatus(k, v) {
  const g = GUIDE[k];
  if (g.min != null) return v >= g.min ? 'ok' : 'low';
  return v <= g.max ? 'ok' : 'high';
}

/* ---------- Προπόνηση ---------- */
function doneSets(ex) { return (ex.sets || []).filter(s => s.done); }
function exStats(ex) {
  let vol = 0, best = 0, top = 0;
  doneSets(ex).forEach(s => {
    const kg = num(s.kg), r = num(s.reps);
    vol += kg * r;
    best = Math.max(best, kg * (1 + r / 30));   // εκτίμηση 1RM (Epley)
    top = Math.max(top, kg);
  });
  return { vol: Math.round(vol), best: round1(best), top, n: doneSets(ex).length };
}
function workoutKcal(w, weight) {
  return w && w.finished ? Math.round(MET_STRENGTH * weight * num(w.minutes, 60) / 60) : 0;
}
// Η τελευταία ολοκληρωμένη φορά που έγινε η ίδια άσκηση, πριν από τη δοσμένη ημέρα.
function prevExercise(state, name, date) {
  const keys = Object.keys(state.workouts).filter(k => k < date).sort().reverse();
  for (const k of keys) {
    const w = state.workouts[k];
    if (!w || !w.finished) continue;
    const ex = (w.exercises || []).find(e => norm(e.name) === norm(name));
    if (ex && doneSets(ex).length) return { date: k, ex };
  }
  return null;
}
function bestBefore(state, name, date) {
  let best = 0;
  Object.keys(state.workouts).forEach(k => {
    if (k >= date) return;
    const w = state.workouts[k];
    if (!w || !w.finished) return;
    (w.exercises || []).forEach(ex => { if (norm(ex.name) === norm(name)) best = Math.max(best, exStats(ex).best); });
  });
  return best;
}
// Πρόταση αύξησης φορτίου όταν πέτυχες όλα τα σετ με τα στοχευόμενα reps.
function overloadHint(ex) {
  const t = ex.target || {}, sets = ex.sets || [];
  if (!sets.length || !sets.every(s => s.done && num(s.reps) >= num(t.reps))) return '';
  const top = Math.max(...sets.map(s => num(s.kg)));
  const inc = top >= 20 ? 2.5 : 1;
  return `Πέτυχες όλα τα σετ στα ${num(t.reps)} reps → δοκίμασε ${round1(top + inc)} kg την επόμενη φορά.`;
}
function startSession(state, date) {
  const plan = state.plan[weekdayOf(date)] || {};
  const exs = (plan.exercises || []).map(p => {
    const sets = Math.max(1, Math.round(num(p.sets, 3)));
    return {
      name: p.name,
      target: { sets, reps: num(p.reps, 10), kg: num(p.kg, 0) },
      sets: Array.from({ length: sets }, () => ({ reps: num(p.reps, 10), kg: num(p.kg, 0), done: false })),
    };
  });
  state.workouts[date] = { id: uid(), name: plan.name || 'Προπόνηση', minutes: 60, finished: false, exercises: exs };
}
// Σύνοψη περιόδου [from, to] για σύγκριση εβδομάδων.
function periodStats(state, from, to) {
  let kcalSum = 0, foodDays = 0, protSum = 0, wSum = 0, wN = 0, sessions = 0, vol = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const f = state.food[d];
    if (f && f.length) { const t = sumTotals(f); kcalSum += t.kcal; protSum += t.protein; foodDays++; }
    if (state.weights[d] != null) { wSum += num(state.weights[d]); wN++; }
    const w = state.workouts[d];
    if (w && w.finished) { sessions++; (w.exercises || []).forEach(e => { vol += exStats(e).vol; }); }
  }
  return {
    kcal: foodDays ? kcalSum / foodDays : null,
    protein: foodDays ? protSum / foodDays : null,
    weight: wN ? wSum / wN : null,
    sessions,
    vol: Math.round(vol),
  };
}
// Νέα ρεκόρ: όταν η εκτίμηση 1RM μιας άσκησης ξεπερνά την προηγούμενη καλύτερη.
function prList(state) {
  const best = {}, out = [];
  Object.keys(state.workouts).sort().forEach(date => {
    const w = state.workouts[date];
    if (!w || !w.finished) return;
    (w.exercises || []).forEach(ex => {
      const key = norm(ex.name), b = exStats(ex).best;
      if (b <= 0) return;
      if (best[key] && b > best[key]) out.push({ date, name: ex.name, best: b, prev: best[key] });
      best[key] = Math.max(best[key] || 0, b);
    });
  });
  return out.slice(-10).reverse();
}

/* ---------- Κατάσταση εφαρμογής ---------- */
let S = emptyState();
const ui = { tab: 'today', date: ymd(), addOpen: false, addMode: 'scan', addMeal: 'lunch', product: null, bc: '' };
let loaded = false, saveTimer = null, inFlight = false, pending = false;

function cur() { return S.workouts[ui.date]; }
function setStatus(t) { const s = document.getElementById('gymStatus'); if (s) s.textContent = t; }
function setMsg(t) { const m = document.getElementById('lookupMsg'); if (m) m.textContent = t; }

function queueSave() {
  try { localStorage.setItem('gym-backup', JSON.stringify(S)); } catch (_) { /* προαιρετικό αντίγραφο */ }
  if (!loaded) { setStatus('Δεν αποθηκεύεται: η φόρτωση από τον διακομιστή απέτυχε. Ανανέωσε τη σελίδα.'); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 400);
}
async function saveNow() {
  if (inFlight) { pending = true; return; }
  inFlight = true; setStatus('Αποθήκευση…');
  try {
    const r = await fetch(GYM.api + '?action=save', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': GYM.csrf },
      body: JSON.stringify(S),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || 'save');
    setStatus('Αποθηκεύτηκε ✓');
  } catch (e) {
    setStatus('Η αποθήκευση απέτυχε. Δοκιμάζω ξανά στην επόμενη αλλαγή.');
  } finally {
    inFlight = false;
    if (pending) { pending = false; saveNow(); }
  }
}
async function load() {
  setStatus('Φόρτωση…');
  try {
    const r = await fetch(GYM.api + '?action=load', { credentials: 'same-origin', headers: { 'X-CSRF-Token': GYM.csrf } });
    const j = await r.json();
    if (!r.ok || !j.ok) throw new Error('load');
    S = normalize(j.data);
    loaded = true;
    setStatus('Συγχρονισμένο ✓');
  } catch (e) {
    try { const b = localStorage.getItem('gym-backup'); if (b) S = normalize(JSON.parse(b)); } catch (_) { /* χωρίς αντίγραφο */ }
    setStatus('Δεν ήταν δυνατή η σύνδεση με τον διακομιστή. Εμφανίζεται το τοπικό αντίγραφο.');
  }
  render();
}

/* ---------- Ενέργειες που αλλάζουν την εικόνα ---------- */
function commit() { render(); queueSave(); }
function addFood(item) {
  const d = ui.date;
  S.food[d] = S.food[d] || [];
  S.food[d].push(Object.assign({ id: uid(), meal: ui.addMeal }, item));
  const key = e => norm(e.name) + '|' + Math.round(num(e.per100.kcal));
  const k0 = key(item);
  S.recent = [Object.assign({}, item), ...S.recent.filter(r => key(r) !== k0)].slice(0, 30);
  ui.addOpen = false; ui.product = null;
  commit();
}

/* ---------- Σάρωση barcode ---------- */
let scanStream = null, scanTimer = null;
function scanStop() {
  clearInterval(scanTimer); scanTimer = null;
  if (scanStream) { scanStream.getTracks().forEach(t => t.stop()); scanStream = null; }
  const v = document.getElementById('scanVideo'); if (v) v.srcObject = null;
  const box = document.getElementById('scan'); if (box) box.hidden = true;
}
async function lookupBarcode(code) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json` +
    '?fields=code,product_name,brands,serving_size,nutriments,ingredients_text,allergens_tags,additives_tags,nutrient_levels,nutriscore_grade';
  const r = await fetch(url);
  if (!r.ok) throw new Error('http ' + r.status);
  const j = await r.json();
  if (j.status !== 1 || !j.product) return null;
  const p = j.product, n = p.nutriments || {};
  const kcal = n['energy-kcal_100g'] ?? (n.energy_100g != null ? n.energy_100g / 4.184 : 0);
  // Νάτριο: από το sodium_100g (g) ή από το αλάτι (salt_100g, g) διά 2,5
  const sodium = n.sodium_100g != null ? n.sodium_100g * 1000 : (n.salt_100g != null ? n.salt_100g * 400 : 0);
  return {
    barcode: code,
    name: p.product_name || 'Άγνωστο προϊόν',
    brand: p.brands || '',
    serving: p.serving_size || '',
    nutriscore: String(p.nutriscore_grade || '').toUpperCase(),
    ingredients: p.ingredients_text || '',
    allergens: (p.allergens_tags || []).map(t => t.replace(/^[a-z]{2}:/, '')),
    additives: (p.additives_tags || []).map(t => t.replace(/^[a-z]{2}:/, '')),
    levels: p.nutrient_levels || {},
    per100: {
      kcal: round1(kcal), protein: round1(n.proteins_100g || 0), carbs: round1(n.carbohydrates_100g || 0),
      fat: round1(n.fat_100g || 0), fiber: round1(n.fiber_100g || 0), sugar: round1(n.sugars_100g || 0),
      satfat: round1(n['saturated-fat_100g'] || 0), sodium: Math.round(sodium),
    },
  };
}

/* ---------- Απόδοση ---------- */
function render() {
  const app = document.getElementById('app');
  if (!app) return;
  const body = ui.tab === 'today' ? renderToday() : ui.tab === 'goals' ? renderGoals() : ui.tab === 'library' ? renderLibrary() : ui.tab === 'plan' ? renderPlan() : renderProgress();
  const showDate = ui.tab === 'today' || ui.tab === 'progress';
  app.innerHTML = `<div class="seg tabs">${TABS.map(([k, l]) => `<button class="${ui.tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${l}</button>`).join('')}</div>` +
    (showDate ? dateBar() : '') + body;
}
function dateBar() {
  return `<div class="datebar"><button class="ghost" data-act="day" data-d="-1" aria-label="Προηγούμενη ημέρα">‹</button>` +
    `<input type="date" value="${ui.date}" data-chg="date" aria-label="Ημερομηνία">` +
    `<button class="ghost" data-act="day" data-d="1" aria-label="Επόμενη ημέρα">›</button>` +
    `<button class="ghost" data-act="day" data-d="0">Σήμερα</button></div>`;
}
function macro(label, v, t) {
  const pct = t ? Math.min(100, v / t * 100) : 0;
  return `<div class="macro"><div class="row between small"><span>${label}</span><span>${Math.round(v)} / ${t} g</span></div><div class="bar thin"><i style="width:${pct.toFixed(1)}%"></i></div></div>`;
}

function renderToday() {
  const d = ui.date, t = targets(S.profile), tot = sumTotals(S.food[d] || []);
  const w = S.workouts[d], burn = workoutKcal(w, S.profile.weight);
  const left = Math.round(t.kcal - tot.kcal);
  const pct = Math.min(100, t.kcal ? tot.kcal / t.kcal * 100 : 0);
  let h = `<section class="card"><h2>Θερμίδες</h2>
    <div class="sum"><div><span class="big">${Math.round(tot.kcal)}</span> <span class="muted">/ ${t.kcal} kcal (στόχος)</span></div>
    <div class="${left < 0 ? 'bad' : 'good'}">${left >= 0 ? `Απομένουν ${left} kcal` : `Πάνω κατά ${-left} kcal`}</div></div>
    <div class="bar"><i style="width:${pct.toFixed(1)}%"></i></div>
    ${burn ? `<p class="muted small">Καύση από την προπόνηση (εκτίμηση): ${burn} kcal</p>` : ''}
    ${macro('Πρωτεΐνη', tot.protein, t.protein)}${macro('Υδατάνθρακες', tot.carbs, t.carbs)}${macro('Λιπαρά', tot.fat, t.fat)}
  </section>`;

  h += `<section class="card"><h2>Υγεία σήμερα</h2><div class="chips">` +
    ['fiber', 'sodium', 'satfat', 'sugar'].map(k => {
      const g = GUIDE[k], v = tot[k], st = guideStatus(k, v);
      return `<div class="chip ${st}"><b>${g.label}</b><span>${Math.round(v)} ${g.unit}</span><small>${g.hint}</small></div>`;
    }).join('') + `</div></section>`;

  h += `<section class="card"><div class="row between"><h2>Γεύματα</h2><button class="primary-btn" data-act="addOpen">+ Τροφή</button></div>`;
  if (ui.addOpen) h += addPanel();
  MEALS.forEach(([k, label]) => {
    const list = (S.food[d] || []).filter(e => e.meal === k);
    const kc = Math.round(sumTotals(list).kcal);
    h += `<div class="meal"><div class="row between"><b>${label}</b><span class="muted small">${kc} kcal</span></div>` +
      (list.length ? list.map(e => {
        const et = entryTotals(e);
        return `<div class="item"><div><b>${esc(e.name)}</b><small class="muted">${esc(e.brand || '')}${e.brand ? ' · ' : ''}${num(e.grams)} g · ${Math.round(et.kcal)} kcal · P ${round1(et.protein)} g</small></div>` +
          `<button class="ghost" data-act="delFood" data-id="${esc(e.id)}" aria-label="Διαγραφή">✕</button></div>`;
      }).join('') : '<p class="muted small">—</p>') + `</div>`;
  });
  h += `</section>`;

  const wv = S.water[d] || 0;
  h += `<section class="card"><h2>Νερό</h2><p><b>${wv}</b> / ${t.water} ml</p>
    <div class="row wrap"><button class="ghost" data-act="water" data-ml="250">+250 ml</button><button class="ghost" data-act="water" data-ml="500">+500 ml</button><button class="ghost" data-act="water" data-ml="-250">−250 ml</button><button class="ghost" data-act="waterReset">Μηδενισμός</button></div></section>`;

  h += `<section class="card"><h2>Βάρος</h2><label>Σημερινό βάρος (kg)
    <input type="number" step="0.1" inputmode="decimal" data-inp="weight" value="${S.weights[d] ?? ''}"></label>
    <p class="muted small">Όταν το καταχωρείς για σήμερα, ενημερώνει και τους υπολογισμούς στους Στόχους.</p></section>`;

  h += libStrip();
  h += workoutCard(d, w);
  return h;
}

function addPanel() {
  const m = ui.addMode;
  const tabs = `<div class="seg"><button class="${m === 'scan' ? 'on' : ''}" data-act="addMode" data-m="scan">Barcode</button>` +
    `<button class="${m === 'recent' ? 'on' : ''}" data-act="addMode" data-m="recent">Πρόσφατα</button>` +
    `<button class="${m === 'manual' ? 'on' : ''}" data-act="addMode" data-m="manual">Χειροκίνητα</button></div>`;
  let body;
  if (ui.product) body = productForm(ui.product);
  else if (m === 'scan') {
    body = `<div class="row wrap"><input id="bc" inputmode="numeric" placeholder="Αριθμός barcode" class="grow" value="${esc(ui.bc)}" data-inp="bc">` +
      `<button class="ghost" data-act="lookup">Αναζήτηση</button><button class="primary-btn" data-act="scanStart">📷 Σάρωση</button></div>` +
      `<p class="muted small">Στοιχεία από την Open Food Facts (ανοιχτή βάση τροφίμων). Η κάμερα λειτουργεί μόνο σε HTTPS.</p><p id="lookupMsg" class="small"></p>`;
  } else if (m === 'recent') {
    body = S.recent.length ? S.recent.map((r, i) =>
      `<button class="item ghost wide" data-act="pickRecent" data-i="${i}"><span><b>${esc(r.name)}</b><small class="muted">${Math.round(num(r.per100.kcal))} kcal / 100 g</small></span></button>`).join('')
      : '<p class="muted small">Δεν υπάρχουν ακόμη πρόσφατα προϊόντα.</p>';
  } else body = manualForm();
  return `<div class="addpanel">${tabs}${body}<div class="row"><button class="ghost small" data-act="addClose">Κλείσιμο</button></div></div>`;
}
function mealSelect() {
  return `<label>Γεύμα <select data-inp="meal">${MEALS.map(([k, l]) => `<option value="${k}" ${k === ui.addMeal ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
}
function productForm(p) {
  const L = p.levels || {};
  const lv = (k, label) => L[k] ? `<span class="tag lv-${esc(L[k])}">${label}: ${({ low: 'χαμηλά', moderate: 'μέτρια', high: 'υψηλά' })[L[k]] || esc(L[k])}</span>` : '';
  const n = p.per100 || {};
  return `<div class="product"><b>${esc(p.name)}</b><small class="muted">${esc(p.brand)}${p.serving ? ' · μερίδα: ' + esc(p.serving) : ''}${p.nutriscore ? ' · Nutri-Score ' + esc(p.nutriscore) : ''}</small>
    <div class="chips-inline">${lv('fat', 'Λιπαρά')}${lv('saturated-fat', 'Κορεσμένα')}${lv('sugars', 'Σάκχαρα')}${lv('salt', 'Αλάτι')}</div>
    <p class="small">Ανά 100 g: ${Math.round(num(n.kcal))} kcal · Πρωτ. ${num(n.protein)} g · Υδ. ${num(n.carbs)} g · Λιπ. ${num(n.fat)} g · Ίνες ${num(n.fiber)} g · Σάκχ. ${num(n.sugar)} g · Νάτριο ${Math.round(num(n.sodium))} mg</p>
    ${p.ingredients ? `<details><summary>Συστατικά</summary><p class="small">${esc(p.ingredients)}</p></details>` : ''}
    ${(p.allergens || []).length ? `<p class="small"><b>Αλλεργιογόνα:</b> ${p.allergens.map(x => esc(x)).join(', ')}</p>` : ''}
    ${(p.additives || []).length ? `<p class="small"><b>Πρόσθετα (E):</b> ${p.additives.map(x => esc(x)).join(', ')}</p>` : ''}
    <div class="row wrap"><label>Γραμμάρια <input id="grams" type="number" inputmode="decimal" value="${p.grams}"></label>${mealSelect()}
      <button class="primary-btn" data-act="addProduct">Πρόσθεσε</button><button class="ghost" data-act="clearProduct">Άκυρο</button></div></div>`;
}
function manualForm() {
  const f = (id, label, ph = '0') => `<label>${label}<input id="${id}" inputmode="decimal" placeholder="${ph}"></label>`;
  return `<div class="grid2">${f('mn_name', 'Όνομα', 'π.χ. Κοτόπουλο')}${f('mn_grams', 'Γραμμάρια', '100')}${f('mn_kcal', 'kcal / 100 g')}` +
    `${f('mn_protein', 'Πρωτεΐνη / 100 g')}${f('mn_carbs', 'Υδατ. / 100 g')}${f('mn_fat', 'Λιπαρά / 100 g')}${f('mn_fiber', 'Ίνες / 100 g')}` +
    `${f('mn_sugar', 'Σάκχαρα / 100 g')}${f('mn_satfat', 'Κορεσμένα / 100 g')}${f('mn_sodium', 'Νάτριο mg / 100 g')}</div>` +
    `<div class="row wrap">${mealSelect()}<button class="primary-btn" data-act="addManual">Πρόσθεσε</button></div>`;
}

function workoutCard(d, w) {
  if (!w) {
    const plan = S.plan[weekdayOf(d)];
    const hasPlan = plan && (plan.exercises || []).length;
    return `<section class="card"><h2>Προπόνηση</h2>` +
      (hasPlan ? `<p class="muted small">Πρόγραμμα ${DAYS[weekdayOf(d)]}: ${esc(plan.name || '')} · ${plan.exercises.length} ασκήσεις</p>
        <button class="primary-btn" data-act="startWorkout">Ξεκίνα από το πρόγραμμα</button>` : `<p class="muted small">Δεν υπάρχει πρόγραμμα για ${DAYS[weekdayOf(d)]}. Φτιάξε το στην καρτέλα Πρόγραμμα.</p>`) +
      ` <button class="ghost" data-act="newWorkout">Κενή προπόνηση</button></section>`;
  }
  let h = `<section class="card"><div class="row between"><h2>Προπόνηση</h2>${w.finished ? '<span class="tag ok">Ολοκληρώθηκε</span>' : ''}</div>
    <div class="row wrap"><label class="grow">Όνομα<input data-inp="wmeta" data-k="name" value="${esc(w.name)}"></label>
    <label>Λεπτά<input type="number" inputmode="numeric" data-inp="wmeta" data-k="minutes" value="${w.minutes}"></label></div>`;
  (w.exercises || []).forEach((ex, i) => {
    const st = exStats(ex);
    const prev = prevExercise(S, ex.name, d);
    let cmp = '';
    if (prev) {
      const ps = exStats(prev.ex);
      const dv = ps.vol ? Math.round((st.vol - ps.vol) / ps.vol * 100) : null;
      cmp = `<small class="muted">Προηγ. ${fmtDate(prev.date)}: ${ps.vol} kg·reps${dv != null ? ` · <span class="${dv >= 0 ? 'good' : 'bad'}">${dv >= 0 ? '+' : ''}${dv}%</span>` : ''}</small>`;
    }
    const isPR = st.best > 0 && st.best > bestBefore(S, ex.name, d);
    const hint = overloadHint(ex);
    h += `<div class="ex"><div class="row between exhead">${thumbHTML(ex.name, 40)}<b class="grow">${esc(ex.name)}${isPR ? ' <span class="tag pr">🏆 Νέο ρεκόρ</span>' : ''}</b>
      <button class="ghost" data-act="delEx" data-i="${i}" aria-label="Διαγραφή άσκησης">✕</button></div>
      ${cmp ? `<div>${cmp}</div>` : ''}${hint ? `<small class="hint">${esc(hint)}</small>` : ''}
      <div class="sets">${(ex.sets || []).map((s, j) => `<div class="set"><span>${j + 1}</span>
        <label>kg<input type="number" step="0.5" inputmode="decimal" data-inp="setVal" data-i="${i}" data-j="${j}" data-k="kg" value="${s.kg}"></label>
        <label>reps<input type="number" inputmode="numeric" data-inp="setVal" data-i="${i}" data-j="${j}" data-k="reps" value="${s.reps}"></label>
        <button class="${s.done ? 'done' : 'ghost'}" data-act="setDone" data-i="${i}" data-j="${j}" aria-label="Ολοκληρώθηκε">✓</button>
        <button class="ghost" data-act="delSet" data-i="${i}" data-j="${j}" aria-label="Αφαίρεση σετ">−</button></div>`).join('')}</div>
      <p class="muted small">Σύνολο: ${st.vol} kg·reps · ${st.n} σετ ολοκληρωμένα</p>
      <button class="ghost small" data-act="addSet" data-i="${i}">+ Σετ</button></div>`;
  });
  h += `<div class="row wrap"><input id="newEx" placeholder="Νέα άσκηση" class="grow"><button class="ghost" data-act="addEx">+ Άσκηση</button></div>
    <div class="row wrap"><button class="primary-btn" data-act="finish">${w.finished ? 'Ξανάνοιξε' : 'Ολοκλήρωση προπόνησης'}</button>
    <button class="ghost" data-act="delWorkout">Διαγραφή</button></div>`;
  if (w.finished) h += `<p class="muted small">Εκτιμώμενη καύση: ${workoutKcal(w, S.profile.weight)} kcal (MET ${MET_STRENGTH}, ${num(w.minutes, 60)} λεπτά)</p>`;
  return h + '</section>';
}

function renderGoals() {
  const p = S.profile;
  const select = (opts, val, k) => `<select data-inp="profile" data-k="${k}">${opts.map(([v, l]) =>
    `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  return `<section class="card"><h2>Τα στοιχεία σου</h2><div class="grid2">
      <label>Φύλο${select([['m', 'Άνδρας'], ['f', 'Γυναίκα']], p.sex, 'sex')}</label>
      <label>Ηλικία<input type="number" inputmode="numeric" data-inp="profile" data-k="age" value="${p.age}"></label>
      <label>Ύψος (cm)<input type="number" inputmode="numeric" data-inp="profile" data-k="height" value="${p.height}"></label>
      <label>Βάρος (kg)<input type="number" step="0.1" inputmode="decimal" data-inp="profile" data-k="weight" value="${p.weight}"></label>
      <label class="span2">Δραστηριότητα${select(ACTIVITY, p.activity, 'activity')}</label>
      <label class="span2">Στόχος${select(GOALS, p.goal, 'goal')}</label>
      <label>Επιθυμητό βάρος (kg)<input type="number" step="0.1" inputmode="decimal" data-inp="profile" data-k="targetWeight" value="${p.targetWeight ?? ''}"></label>
      <label>Ρυθμός (kg/εβδομάδα)${select([[0.25, '0,25'], [0.5, '0,5'], [0.75, '0,75'], [1, '1']], p.rate, 'rate')}</label>
    </div><p class="muted small">Αδυνάτισμα: 0,25–1 kg/εβδ. · Αύξηση μυών: 0,25–0,5 kg/εβδ.</p></section>
    <section class="card"><h2>Οι υπολογισμοί σου</h2><div id="results">${resultsHTML()}</div></section>`;
}
function resultsHTML() {
  const p = S.profile, t = targets(p);
  return `<div class="stats">
      <div><b>${t.kcal}</b><span>kcal/ημέρα (στόχος)</span></div>
      <div><b>${t.protein} g</b><span>Πρωτεΐνη/ημέρα (≈ ${Math.round(t.protein / 4)} g ανά γεύμα)</span></div>
      <div><b>${t.carbs} g</b><span>Υδατάνθρακες/ημέρα</span></div>
      <div><b>${t.fat} g</b><span>Λιπαρά/ημέρα</span></div>
      <div><b>${t.water} ml</b><span>Νερό/ημέρα</span></div>
      <div><b>${t.tdee}</b><span>Συνολική δαπάνη (TDEE)</span></div>
      <div><b>${t.bmr}</b><span>Βασικός μεταβολισμός (BMR)</span></div>
    </div>
    ${t.adj ? `<p class="muted small">Προσαρμογή για τον στόχο: ${t.adj > 0 ? '+' : ''}${t.adj} kcal/ημέρα</p>` : ''}
    ${t.eta ? `<p>Με τον ρυθμό που επέλεξες φτάνεις τα ${p.targetWeight} kg περίπου στις <b>${fmtDate(t.eta)}</b> (≈ ${round1(t.weeks)} εβδομάδες).</p>` : ''}
    ${t.warn ? `<p class="warn">${esc(t.warn)}</p>` : ''}
    <p class="muted small">Οι τιμές είναι εκτιμήσεις (τύπος Mifflin-St Jeor). Δεν αντικαθιστούν ιατρική ή διαιτολογική συμβουλή.</p>`;
}

function renderPlan() {
  let h = `<section class="card"><h2>Εβδομαδιαίο πρόγραμμα</h2>
    <p class="muted small">Όρισε τις ασκήσεις κάθε ημέρας. Όταν πατάς «Ξεκίνα από το πρόγραμμα», οι σειρές φορτώνονται αυτόματα στη σημερινή προπόνηση, όπου τις αλλάζεις όπως θέλεις.</p></section>`;
  for (let wd = 1; wd <= 7; wd++) {
    const k = wd % 7;
    const day = S.plan[k] || { name: '', exercises: [] };
    const exs = day.exercises || [];
    h += `<section class="card"><div class="row between"><b>${DAYS[k]}</b>
      <input class="grow" placeholder="Όνομα ημέρας (π.χ. Push)" value="${esc(day.name)}" data-inp="planName" data-d="${k}" aria-label="Όνομα ημέρας"></div>
      ${exs.length ? `<div class="plan-head small muted"><span>Άσκηση</span><span>Σετ</span><span>Reps</span><span>Kg</span><span></span></div>` : ''}`;
    exs.forEach((ex, i) => {
      h += `<div class="plan-row">
        <input value="${esc(ex.name)}" data-inp="planEx" data-d="${k}" data-i="${i}" data-k="name" aria-label="Άσκηση">
        <input type="number" inputmode="numeric" value="${ex.sets}" data-inp="planEx" data-d="${k}" data-i="${i}" data-k="sets" aria-label="Σετ">
        <input type="number" inputmode="numeric" value="${ex.reps}" data-inp="planEx" data-d="${k}" data-i="${i}" data-k="reps" aria-label="Reps">
        <input type="number" step="0.5" inputmode="decimal" value="${ex.kg}" data-inp="planEx" data-d="${k}" data-i="${i}" data-k="kg" aria-label="Kg">
        <button class="ghost" data-act="planDel" data-d="${k}" data-i="${i}" aria-label="Διαγραφή">✕</button></div>`;
    });
    h += `<button class="ghost small" data-act="planAdd" data-d="${k}">+ Άσκηση</button></section>`;
  }
  return h;
}

function weightChart(date) {
  const pts = [];
  for (let i = 59; i >= 0; i--) {
    const d = addDays(date, -i);
    if (S.weights[d] != null) pts.push({ i: 59 - i, v: num(S.weights[d]) });
  }
  if (pts.length < 2) return '<p class="muted small">Χρειάζονται τουλάχιστον 2 ζυγίσματα για το γράφημα (τελευταίες 60 ημέρες).</p>';
  const vals = pts.map(p => p.v), lo = Math.min(...vals) - 0.5, hi = Math.max(...vals) + 0.5;
  const W = 600, H = 200, P = 28;
  const X = i => P + i / 59 * (W - 2 * P), Y = v => H - P - (v - lo) / (hi - lo) * (H - 2 * P);
  const poly = pts.map(p => `${X(p.i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ');
  const dots = pts.map(p => `<circle cx="${X(p.i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="3"/>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Γράφημα βάρους">
    <line x1="${P}" x2="${W - P}" y1="${H - P}" y2="${H - P}" stroke="#dfe5ef"/>
    <polyline fill="none" stroke="currentColor" stroke-width="2.5" points="${poly}"/>
    <g fill="currentColor">${dots}</g>
    <text x="4" y="${Y(hi - 0.5) + 4}" font-size="12" fill="#75809a">${(hi - 0.5).toFixed(1)}</text>
    <text x="4" y="${Y(lo + 0.5)}" font-size="12" fill="#75809a">${(lo + 0.5).toFixed(1)}</text></svg>`;
}
function dif(a, b, dec = 0) {
  if (a == null || b == null) return '';
  const f = 10 ** dec, dd = Math.round((a - b) * f) / f;
  if (dd === 0) return '';
  return ` <span class="${dd > 0 ? 'up' : 'down'} small">${dd > 0 ? '+' : ''}${dd}</span>`;
}
function renderProgress() {
  const d = ui.date;
  const a = periodStats(S, addDays(d, -6), d), b = periodStats(S, addDays(d, -13), addDays(d, -7));
  const r0 = v => v == null ? '—' : Math.round(v), r1 = v => v == null ? '—' : round1(v);
  const cmpRow = (label, x, y, f, unit) => {
    const dd = x != null && y != null ? round1(x - y) : null;
    return `<tr><td>${label}</td><td>${f(x)} ${unit}</td><td>${f(y)} ${unit}</td><td>${dd == null || dd === 0 ? '' : `<span class="${dd > 0 ? 'up' : 'down'}">${dd > 0 ? '+' : ''}${dd}</span>`}</td></tr>`;
  };
  let h = `<section class="card"><h2>Εβδομάδα με προηγούμενη</h2>
    <p class="muted small">Τελευταίες 7 ημέρες (έως ${fmtDate(d)}) σε σύγκριση με τις 7 πριν από αυτές.</p>
    <div class="scroll"><table class="tbl"><tr><th></th><th>Τρέχουσα</th><th>Προηγ.</th><th>Διαφορά</th></tr>
      ${cmpRow('Θερμίδες/ημέρα', a.kcal, b.kcal, r0, 'kcal')}
      ${cmpRow('Πρωτεΐνη/ημέρα', a.protein, b.protein, r0, 'g')}
      ${cmpRow('Μέσο βάρος', a.weight, b.weight, r1, 'kg')}
      ${cmpRow('Προπονήσεις', a.sessions, b.sessions, r0, '')}
      ${cmpRow('Όγκος (kg·reps)', a.vol, b.vol, r0, '')}
    </table></div></section>`;

  let prev = { kcal: null, w: null, vol: null };
  let rows = '';
  for (let i = 13; i >= 0; i--) {
    const day = addDays(d, -i), f = S.food[day] || [];
    const t = f.length ? sumTotals(f) : null;
    const kc = t ? t.kcal : null, pr = t ? t.protein : null;
    const wt = S.weights[day] != null ? num(S.weights[day]) : null;
    const w = S.workouts[day];
    const vol = w && w.finished ? (w.exercises || []).reduce((s, e) => s + exStats(e).vol, 0) : null;
    rows += `<tr><td>${fmtDate(day).slice(0, 5)}</td>
      <td>${kc == null ? '—' : Math.round(kc)}${dif(kc, prev.kcal)}</td>
      <td>${pr == null ? '—' : Math.round(pr)}</td>
      <td>${wt == null ? '—' : wt}${dif(wt, prev.w, 1)}</td>
      <td>${vol == null ? '—' : vol}${dif(vol, prev.vol)}</td></tr>`;
    if (kc != null) prev.kcal = kc;
    if (wt != null) prev.w = wt;
    if (vol != null) prev.vol = vol;
  }
  h += `<section class="card"><h2>Ημέρες με διαφορά από την προηγούμενη καταγραφή</h2>
    <div class="scroll"><table class="tbl"><tr><th>Ημ.</th><th>kcal</th><th>Πρωτ.</th><th>Βάρος</th><th>Όγκος</th></tr>${rows}</table></div>
    <p class="muted small">Η διαφορά (±) υπολογίζεται σε σχέση με την τελευταία ημέρα που έχει καταγραφή για αυτό το μέγεθος.</p></section>`;

  const prs = prList(S);
  h += `<section class="card"><h2>Ρεκόρ δύναμης</h2>` + (prs.length ? prs.map(p =>
    `<div class="item"><span><b>${esc(p.name)}</b><small class="muted">${fmtDate(p.date)} · εκτ. 1RM ${p.best} kg (πριν ${p.prev})</small></span><span class="tag pr">🏆</span></div>`).join('')
    : '<p class="muted small">Θα εμφανιστούν εδώ όταν ξεπεράσεις την προηγούμενη καλύτερη επίδοση μιας άσκησης.</p>') + `</section>`;

  h += `<section class="card"><h2>Βάρος (τελευταίες 60 ημέρες)</h2>${weightChart(d)}</section>`;
  h += `<section class="card"><h2>Αντίγραφο δεδομένων</h2><p class="muted small">Κατέβασε όλα τα δεδομένα σου σε αρχείο JSON.</p>
    <button class="ghost" data-act="exportData">Εξαγωγή JSON</button></section>`;
  return h;
}

/* ---------- Χειριστές ---------- */
const ACTS = {
  tab(el) { ui.tab = el.dataset.tab; render(); },
  day(el) { const n = +el.dataset.d; ui.date = n === 0 ? ymd() : addDays(ui.date, n); ui.addOpen = false; ui.product = null; render(); },
  addOpen() { ui.addOpen = true; ui.product = null; render(); },
  addClose() { ui.addOpen = false; ui.product = null; render(); },
  addMode(el) { ui.addMode = el.dataset.m; ui.product = null; render(); },
  clearProduct() { ui.product = null; render(); },
  pickRecent(el) {
    const r = S.recent[+el.dataset.i]; if (!r) return;
    ui.product = Object.assign({}, r, { grams: servingGrams(r.serving) || 100 });
    render();
  },
  async lookup() {
    const code = String(ui.bc || '').replace(/\D/g, '');
    if (!code) { setMsg('Γράψε έναν αριθμό barcode.'); return; }
    setMsg('Αναζήτηση…');
    try {
      const p = await lookupBarcode(code);
      if (!p) { setMsg('Το προϊόν δεν βρέθηκε. Πρόσθεσέ το χειροκίνητα.'); return; }
      ui.product = Object.assign({}, p, { grams: servingGrams(p.serving) || 100 });
      render();
    } catch (e) {
      setMsg('Σφάλμα σύνδεσης με τη βάση τροφίμων. Δοκίμασε ξανά ή πρόσθεσε χειροκίνητα.');
    }
  },
  async scanStart() {
    const box = document.getElementById('scan'), msg = document.getElementById('scanMsg'), video = document.getElementById('scanVideo');
    if (!box || !msg || !video) return;
    box.hidden = false;
    if (!('BarcodeDetector' in window) || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
      msg.textContent = 'Η ζωντανή σάρωση δεν υποστηρίζεται σε αυτόν τον browser (δοκίμασε Chrome ή Edge). Γράψε τον αριθμό του barcode χειροκίνητα.';
      return;
    }
    try {
      const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
      scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      video.srcObject = scanStream;
      await video.play();
      msg.textContent = 'Στόχευσε τον γραμμωτό κώδικα…';
      scanTimer = setInterval(async () => {
        try {
          const codes = await det.detect(video);
          if (codes.length) {
            ui.bc = codes[0].rawValue;
            scanStop();
            await ACTS.lookup();
          }
        } catch (e) { /* συνεχίζουμε τη σάρωση */ }
      }, 400);
    } catch (e) {
      msg.textContent = 'Δεν δόθηκε πρόσβαση στην κάμερα. Γράψε τον αριθμό χειροκίνητα.';
    }
  },
  scanStop() { scanStop(); },
  addProduct() {
    const p = ui.product; if (!p) return;
    const g = num(document.getElementById('grams') && document.getElementById('grams').value, 0);
    if (!(g > 0)) { alert('Βάλε τα γραμμάρια της μερίδας.'); return; }
    addFood({ name: p.name, brand: p.brand || '', barcode: p.barcode || '', grams: g, per100: p.per100, ingredients: p.ingredients || '', allergens: p.allergens || [], additives: p.additives || [], levels: p.levels || {}, nutriscore: p.nutriscore || '', serving: p.serving || '' });
  },
  addManual() {
    const val = id => num(document.getElementById(id) && document.getElementById(id).value, 0);
    const name = String((document.getElementById('mn_name') || {}).value || '').trim();
    const grams = val('mn_grams');
    if (!name || !(grams > 0)) { alert('Βάλε όνομα και γραμμάρια.'); return; }
    addFood({
      name, brand: '', barcode: '', grams,
      per100: { kcal: val('mn_kcal'), protein: val('mn_protein'), carbs: val('mn_carbs'), fat: val('mn_fat'), fiber: val('mn_fiber'), sugar: val('mn_sugar'), satfat: val('mn_satfat'), sodium: val('mn_sodium') },
      ingredients: '', allergens: [], additives: [], levels: {}, nutriscore: '', serving: '',
    });
  },
  delFood(el) { const d = ui.date; S.food[d] = (S.food[d] || []).filter(e => e.id !== el.dataset.id); commit(); },
  water(el) { const d = ui.date; S.water[d] = Math.max(0, (S.water[d] || 0) + num(el.dataset.ml)); commit(); },
  waterReset() { delete S.water[ui.date]; commit(); },
  startWorkout() { startSession(S, ui.date); commit(); },
  newWorkout() { S.workouts[ui.date] = { id: uid(), name: 'Προπόνηση', minutes: 60, finished: false, exercises: [] }; commit(); },
  delWorkout() { if (!confirm('Διαγραφή της προπόνησης αυτής της ημέρας;')) return; delete S.workouts[ui.date]; commit(); },
  finish() { const w = cur(); if (!w) return; w.finished = !w.finished; commit(); },
  addEx() {
    const w = cur(); if (!w) return;
    const name = String((document.getElementById('newEx') || {}).value || '').trim();
    if (!name) return;
    w.exercises.push({ name, target: { sets: 3, reps: 10, kg: 0 }, sets: [0, 1, 2].map(() => ({ reps: 10, kg: 0, done: false })) });
    commit();
  },
  addSet(el) {
    const ex = cur() && cur().exercises[+el.dataset.i]; if (!ex) return;
    const last = ex.sets[ex.sets.length - 1] || { reps: 10, kg: 0 };
    ex.sets.push({ reps: last.reps, kg: last.kg, done: false });
    commit();
  },
  delSet(el) { const ex = cur() && cur().exercises[+el.dataset.i]; if (!ex) return; ex.sets.splice(+el.dataset.j, 1); commit(); },
  delEx(el) { const w = cur(); if (!w) return; w.exercises.splice(+el.dataset.i, 1); commit(); },
  setDone(el) {
    const ex = cur() && cur().exercises[+el.dataset.i]; if (!ex) return;
    const s = ex.sets[+el.dataset.j]; if (!s) return;
    s.done = !s.done; commit();
  },
  planAdd(el) {
    const k = el.dataset.d;
    S.plan[k] = S.plan[k] || { name: '', exercises: [] };
    S.plan[k].exercises = S.plan[k].exercises || [];
    S.plan[k].exercises.push({ name: 'Άσκηση', sets: 3, reps: 10, kg: 0 });
    commit();
  },
  planDel(el) { const day = S.plan[el.dataset.d]; if (day) day.exercises.splice(+el.dataset.i, 1); commit(); },
  exportData() {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'gym-backup.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
};

// Πεδία που αλλάζουν τιμή: αποθηκεύουν χωρίς να ξαναχτίζουν την εικόνα,
// ώστε να μην χάνεται η εστίαση στο πεδίο που γράφεις.
const INP = {
  bc(el) { ui.bc = el.value; },
  meal(el) { ui.addMeal = el.value; },
  weight(el) {
    const d = ui.date, v = String(el.value).trim();
    if (v === '') delete S.weights[d];
    else {
      const n = num(v, 0);
      if (n < 20 || n > 400) return;
      S.weights[d] = round1(n);
      if (d === ymd()) S.profile.weight = S.weights[d];
    }
    queueSave();
  },
  profile(el) {
    const k = el.dataset.k; let v = el.value;
    if (k === 'sex' || k === 'goal') { /* ήδη συμβολοσειρά */ }
    else if (k === 'targetWeight') v = v === '' ? null : num(v, null);
    else v = num(v, 0);
    S.profile[k] = v;
    const r = document.getElementById('results');
    if (r) r.innerHTML = resultsHTML();
    queueSave();
  },
  wmeta(el) {
    const w = cur(); if (!w) return;
    if (el.dataset.k === 'name') w.name = el.value; else w.minutes = num(el.value, 60);
    queueSave();
  },
  setVal(el) {
    const ex = cur() && cur().exercises[+el.dataset.i]; if (!ex) return;
    const s = ex.sets[+el.dataset.j]; if (!s) return;
    s[el.dataset.k] = num(el.value, 0);
    queueSave();
  },
  planName(el) {
    const k = el.dataset.d;
    S.plan[k] = S.plan[k] || { name: '', exercises: [] };
    S.plan[k].name = el.value;
    queueSave();
  },
  planEx(el) {
    const day = S.plan[el.dataset.d]; if (!day) return;
    const ex = (day.exercises || [])[+el.dataset.i]; if (!ex) return;
    const k = el.dataset.k;
    ex[k] = k === 'name' ? el.value : num(el.value, 0);
    queueSave();
  },
};
const CHG = {
  date(el) { ui.date = el.value || ymd(); ui.addOpen = false; ui.product = null; render(); },
};

/* ---------- Βιβλιοθήκη ασκήσεων ---------- */
function allExercises() {
  return EXERCISE_LIB.concat((S.customEx || []).map(c => Object.assign({ pose: 'stand', custom: true }, c)));
}
function findEx(name) { const k = norm(name); return allExercises().find(e => norm(e.name) === k) || null; }
function thumbHTML(name, px = 48) {
  const ex = findEx(name);
  if (ex && ex.photo) return `<img class="thumb" src="${esc(ex.photo)}" width="${px}" height="${px}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
  return exerciseSVG(ex ? ex.pose : 'stand', GROUP_COLORS[ex ? ex.group : ''] || '#4778f5', px);
}
function addExToWorkout(name, date) {
  if (!S.workouts[date]) S.workouts[date] = { id: uid(), name: 'Προπόνηση', minutes: 60, finished: false, exercises: [] };
  S.workouts[date].exercises.push({ name, target: { sets: 3, reps: 10, kg: 0 }, sets: [0, 1, 2].map(() => ({ reps: 10, kg: 0, done: false })) });
}
function libStrip() {
  return `<section class="card"><div class="row between"><h2>Ασκήσεις</h2><button class="ghost small" data-act="tab" data-tab="library">Βιβλιοθήκη</button></div>
    <div class="strip">${allExercises().map(ex => `<button class="tile" data-act="quickEx" data-name="${esc(ex.name)}" aria-label="Πρόσθεσε ${esc(ex.name)} στην προπόνηση">${thumbHTML(ex.name, 64)}<small>${esc(ex.name)}</small><span class="plus">+</span></button>`).join('')}</div>
    <p class="muted small">Πάτα μια άσκηση για να μπει στην προπόνηση της ημέρας.</p></section>`;
}
function libGridHTML() {
  const q = norm(ui.libq), g = ui.libg || 'Όλες', sel = ui.sel || [];
  const list = allExercises().filter(ex => (g === 'Όλες' || ex.group === g) && (!q || norm(ex.name).includes(q)));
  if (!list.length) return '<p class="muted small">Καμία άσκηση με αυτό το φίλτρο.</p>';
  return list.map(ex => {
    const on = sel.includes(ex.name);
    return `<div class="lib-card ${on ? 'on' : ''}"><button class="lib-pick" data-act="libToggle" data-name="${esc(ex.name)}" aria-pressed="${on}">${thumbHTML(ex.name, 72)}<b>${esc(ex.name)}</b><small style="color:${GROUP_COLORS[ex.group] || '#75809a'}">${esc(ex.group)}</small>${on ? '<span class="check">✓</span>' : ''}</button>` +
      (ex.custom ? `<button class="xdel" data-act="libDelCustom" data-id="${esc(ex.id)}" aria-label="Διαγραφή της δικής σου άσκησης">✕</button>` : '') + `</div>`;
  }).join('');
}
function renderLibrary() {
  const sel = ui.sel || [], c = ui.cx || {};
  const day = ui.libDay ?? weekdayOf(ui.date);
  return `<section class="card"><h2>Βιβλιοθήκη ασκήσεων</h2>
      <input type="search" placeholder="Αναζήτηση άσκησης" value="${esc(ui.libq || '')}" data-inp="libq" aria-label="Αναζήτηση άσκησης">
      <div class="seg groups">${['Όλες', ...Object.keys(GROUP_COLORS)].map(g => `<button class="${(ui.libg || 'Όλες') === g ? 'on' : ''}" data-act="libGroup" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>
      <p class="muted small">Πάτα για να επιλέξεις μία ή περισσότερες ασκήσεις.</p>
      <div id="libGrid" class="lib-grid">${libGridHTML()}</div>
    </section>
    <section class="card"><h2>Πρόσθεσε τις επιλεγμένες</h2>
      <p class="muted small">${sel.length} επιλεγμένες</p>
      <div class="row wrap"><button class="primary-btn" data-act="libToWorkout" ${sel.length ? '' : 'disabled'}>Στην προπόνηση της ημέρας</button></div>
      <div class="row wrap" style="margin-top:8px"><select data-inp="libDay" aria-label="Ημέρα προγράμματος" class="grow">${DAYS.map((n, i) => `<option value="${i}" ${i === Number(day) ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <button class="ghost" data-act="libToPlan" ${sel.length ? '' : 'disabled'}>Στο πρόγραμμα</button></div>
    </section>
    <section class="card"><h2>Δική σου άσκηση</h2>
      <p class="muted small">Γράψε την άσκηση όπως θέλεις. Προαιρετικά βάλε link https σε δική σου φωτογραφία.</p>
      <div class="grid2"><label class="span2">Όνομα<input value="${esc(c.name || '')}" data-inp="cx" data-k="name" placeholder="π.χ. Ρεβέρς πεταλούδα"></label>
        <label>Ομάδα<select data-inp="cx" data-k="group">${Object.keys(GROUP_COLORS).map(g => `<option ${c.group === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
        <label>Φωτογραφία (https, προαιρετικό)<input value="${esc(c.photo || '')}" data-inp="cx" data-k="photo" placeholder="https://..."></label></div>
      <p id="cxMsg" class="small"></p>
      <button class="primary-btn" data-act="libAddCustom">Προσθήκη στη βιβλιοθήκη</button>
    </section>`;
}
function setCx(t) { const m = document.getElementById('cxMsg'); if (m) m.textContent = t; }
Object.assign(ACTS, {
  quickEx(el) { addExToWorkout(el.dataset.name, ui.date); commit(); },
  libGroup(el) { ui.libg = el.dataset.g; render(); },
  libToggle(el) {
    ui.sel = ui.sel || [];
    const n = el.dataset.name, i = ui.sel.indexOf(n);
    if (i >= 0) ui.sel.splice(i, 1); else ui.sel.push(n);
    render();
  },
  libToWorkout() {
    const list = ui.sel || []; if (!list.length) return;
    list.forEach(n => addExToWorkout(n, ui.date));
    ui.sel = []; ui.tab = 'today'; commit();
  },
  libToPlan() {
    const list = ui.sel || []; if (!list.length) return;
    const k = String(ui.libDay ?? weekdayOf(ui.date));
    S.plan[k] = S.plan[k] || { name: '', exercises: [] };
    S.plan[k].exercises = S.plan[k].exercises || [];
    list.forEach(n => S.plan[k].exercises.push({ name: n, sets: 3, reps: 10, kg: 0 }));
    ui.sel = []; ui.tab = 'plan'; commit();
  },
  libAddCustom() {
    const c = ui.cx || {};
    const name = String(c.name || '').trim();
    if (!name) { setCx('Γράψε όνομα άσκησης.'); return; }
    if (allExercises().some(e => norm(e.name) === norm(name))) { setCx('Υπάρχει ήδη άσκηση με αυτό το όνομα.'); return; }
    const photo = String(c.photo || '').trim();
    if (photo && !/^https:\/\/[^\s"'<>]+$/.test(photo)) { setCx('Το link φωτογραφίας πρέπει να ξεκινά με https://'); return; }
    S.customEx = [...(S.customEx || []), { id: uid(), name, group: c.group || Object.keys(GROUP_COLORS)[0], photo }];
    ui.cx = {};
    commit();
  },
  libDelCustom(el) { S.customEx = (S.customEx || []).filter(c => c.id !== el.dataset.id); commit(); },
});
Object.assign(INP, {
  libq(el) { ui.libq = el.value; const g = document.getElementById('libGrid'); if (g) g.innerHTML = libGridHTML(); },
  libDay(el) { ui.libDay = Number(el.value); },
  cx(el) { ui.cx = Object.assign({}, ui.cx || {}, { [el.dataset.k]: el.value }); },
});

/* ---------- Εκκίνηση ---------- */
function init() {
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-act]');
    if (el && ACTS[el.dataset.act]) ACTS[el.dataset.act](el, e);
  });
  document.addEventListener('input', e => {
    const el = e.target.closest && e.target.closest('[data-inp]');
    if (el && INP[el.dataset.inp]) INP[el.dataset.inp](el);
  });
  document.addEventListener('change', e => {
    const el = e.target.closest && e.target.closest('[data-chg]');
    if (el && CHG[el.dataset.chg]) CHG[el.dataset.chg](el);
  });
  load();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { targets, bmr, sumTotals, entryTotals, exStats, prevExercise, bestBefore, overloadHint, startSession, servingGrams, periodStats, prList, workoutKcal, normalize, emptyState, guideStatus };
} else if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}
