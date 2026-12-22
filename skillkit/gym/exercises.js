'use strict';
/* Βιβλιοθήκη ασκήσεων Γυμναστηρίου PRO.
   Κάθε άσκηση έχει ομάδα μυών και μια στάση (pose) για τη μικρή εικόνα SVG.
   Οι στάσεις είναι σχηματικές (ραβδόμορφη φιγούρα), όχι φωτογραφίες. */

const GROUP_COLORS = {
  'Στήθος': '#e0524b',
  'Πλάτη': '#2f7fd1',
  'Ώμοι': '#e8922b',
  'Χέρια': '#8a5cd6',
  'Πόδια': '#1f9d6b',
  'Κορμός': '#d4a017',
  'Καρδιο': '#e0457b',
};

// Συντεταγμένες σε καμβά 100x100. H κεφάλι, N ώμοι, P λεκάνη, E/W αγκώνες/καρποί, K/F γόνατα/πόδια.
const POSES = {
  stand:   { H: [50, 12], N: [50, 26], P: [50, 58], E1: [40, 42], W1: [38, 56], E2: [60, 42], W2: [62, 56], K1: [44, 76], F1: [43, 94], K2: [56, 76], F2: [57, 94], g: 96 },
  curl:    { H: [50, 12], N: [50, 26], P: [50, 58], E1: [40, 42], W1: [44, 30], E2: [60, 42], W2: [56, 30], K1: [44, 76], F1: [43, 94], K2: [56, 76], F2: [57, 94], g: 96 },
  lateral: { H: [50, 12], N: [50, 26], P: [50, 58], E1: [30, 36], W1: [14, 36], E2: [70, 36], W2: [86, 36], K1: [44, 76], F1: [43, 94], K2: [56, 76], F2: [57, 94], g: 96 },
  press:   { H: [50, 30], N: [50, 44], P: [50, 68], E1: [34, 34], W1: [34, 14], E2: [66, 34], W2: [66, 14], K1: [44, 88], F1: [42, 100], K2: [56, 88], F2: [58, 100] },
  squat:   { H: [50, 26], N: [50, 38], P: [50, 60], E1: [64, 40], W1: [80, 40], E2: [64, 42], W2: [80, 42], K1: [32, 66], F1: [38, 92], K2: [68, 66], F2: [62, 92], g: 96 },
  lunge:   { H: [50, 16], N: [50, 30], P: [50, 56], E1: [40, 40], W1: [38, 52], E2: [60, 40], W2: [62, 52], K1: [36, 72], F1: [36, 94], K2: [66, 74], F2: [84, 94], g: 96 },
  deadlift:{ H: [50, 18], N: [50, 32], P: [50, 60], E1: [46, 50], W1: [46, 72], E2: [54, 50], W2: [54, 72], K1: [42, 78], F1: [40, 94], K2: [58, 78], F2: [60, 94], g: 96 },
  row:     { H: [74, 28], N: [66, 38], P: [36, 54], E1: [64, 58], W1: [60, 74], E2: [68, 60], W2: [64, 76], K1: [34, 72], F1: [32, 94], K2: [40, 70], F2: [46, 94], g: 96 },
  pullup:  { H: [50, 30], N: [50, 42], P: [50, 66], E1: [36, 30], W1: [38, 12], E2: [64, 30], W2: [62, 12], K1: [46, 86], F1: [46, 100], K2: [54, 86], F2: [54, 100], bar: [20, 8, 80, 8] },
  dip:     { H: [50, 18], N: [50, 34], P: [50, 60], E1: [34, 44], W1: [32, 26], E2: [66, 44], W2: [68, 26], K1: [44, 80], F1: [44, 96], K2: [56, 80], F2: [56, 96], bar: [20, 26, 80, 26] },
  bench:   { H: [16, 52], N: [26, 54], P: [64, 58], E1: [34, 40], W1: [34, 24], E2: [38, 68], W2: [38, 82], K1: [84, 52], F1: [94, 60], K2: [84, 60], F2: [94, 68], g: 72 },
  pushup:  { H: [18, 40], N: [28, 46], P: [62, 56], E1: [30, 70], W1: [30, 86], E2: [34, 70], W2: [34, 86], K1: [78, 64], F1: [92, 80], K2: [78, 64], F2: [92, 80], g: 90 },
  plank:   { H: [16, 50], N: [26, 56], P: [62, 60], E1: [30, 76], W1: [44, 76], E2: [30, 78], W2: [44, 78], K1: [76, 66], F1: [92, 76], K2: [76, 66], F2: [92, 76], g: 84 },
  crunch:  { H: [24, 70], N: [34, 70], P: [66, 76], E1: [44, 62], W1: [52, 58], E2: [44, 64], W2: [52, 60], K1: [74, 56], F1: [88, 74], K2: [78, 58], F2: [92, 76], g: 82 },
  hip:     { H: [18, 58], N: [28, 62], P: [54, 46], E1: [24, 70], W1: [22, 84], E2: [28, 72], W2: [28, 86], K1: [64, 64], F1: [80, 80], K2: [70, 62], F2: [86, 76], g: 90 },
  run:     { H: [56, 12], N: [52, 26], P: [48, 56], E1: [38, 38], W1: [30, 30], E2: [62, 40], W2: [72, 46], K1: [58, 72], F1: [66, 90], K2: [38, 70], F2: [28, 86], g: 96 },
};

const EXERCISE_LIB = [
  // Στήθος
  { name: 'Πάγκος με μπάρα (bench press)', group: 'Στήθος', pose: 'bench' },
  { name: 'Πάγκος με αλτήρες', group: 'Στήθος', pose: 'bench' },
  { name: 'Κάμψεις (push-ups)', group: 'Στήθος', pose: 'pushup' },
  { name: 'Κάμψεις σε κλίση', group: 'Στήθος', pose: 'pushup' },
  { name: 'Dips (στήθος)', group: 'Στήθος', pose: 'dip' },
  { name: 'Πεταλούδα με καλώδια', group: 'Στήθος', pose: 'bench' },
  // Πλάτη
  { name: 'Έλξεις (pull-ups)', group: 'Πλάτη', pose: 'pullup' },
  { name: 'Lat pulldown', group: 'Πλάτη', pose: 'pullup' },
  { name: 'Κωπηλασία με μπάρα', group: 'Πλάτη', pose: 'row' },
  { name: 'Κωπηλασία με αλτήρα', group: 'Πλάτη', pose: 'row' },
  { name: 'Κωπηλασία στο καλώδιο', group: 'Πλάτη', pose: 'row' },
  { name: 'Νεκρή ανάσπαση (deadlift)', group: 'Πλάτη', pose: 'deadlift' },
  { name: 'Face pull', group: 'Πλάτη', pose: 'row' },
  // Ώμοι
  { name: 'Military press (μπάρα)', group: 'Ώμοι', pose: 'press' },
  { name: 'Πιέσεις ώμων με αλτήρες', group: 'Ώμοι', pose: 'press' },
  { name: 'Πλάγιες ανυψώσεις', group: 'Ώμοι', pose: 'lateral' },
  { name: 'Μπροστινές ανυψώσεις', group: 'Ώμοι', pose: 'lateral' },
  { name: 'Reverse fly', group: 'Ώμοι', pose: 'lateral' },
  // Χέρια
  { name: 'Biceps curl με μπάρα', group: 'Χέρια', pose: 'curl' },
  { name: 'Hammer curl', group: 'Χέρια', pose: 'curl' },
  { name: 'Triceps pushdown', group: 'Χέρια', pose: 'dip' },
  { name: 'Skull crushers', group: 'Χέρια', pose: 'bench' },
  { name: 'Diamond push-ups', group: 'Χέρια', pose: 'pushup' },
  // Πόδια
  { name: 'Κάθισμα (back squat)', group: 'Πόδια', pose: 'squat' },
  { name: 'Goblet squat', group: 'Πόδια', pose: 'squat' },
  { name: 'Leg press', group: 'Πόδια', pose: 'squat' },
  { name: 'Lunges', group: 'Πόδια', pose: 'lunge' },
  { name: 'Bulgarian split squat', group: 'Πόδια', pose: 'lunge' },
  { name: 'Step-ups', group: 'Πόδια', pose: 'lunge' },
  { name: 'Romanian deadlift', group: 'Πόδια', pose: 'deadlift' },
  { name: 'Leg curl', group: 'Πόδια', pose: 'deadlift' },
  { name: 'Hip thrust', group: 'Πόδια', pose: 'hip' },
  { name: 'Καλάμια (calf raise)', group: 'Πόδια', pose: 'stand' },
  // Κορμός
  { name: 'Σανίδα (plank)', group: 'Κορμός', pose: 'plank' },
  { name: 'Κοιλιακοί (crunches)', group: 'Κορμός', pose: 'crunch' },
  { name: 'Ανύψωση ποδιών', group: 'Κορμός', pose: 'crunch' },
  { name: 'Dead bug', group: 'Κορμός', pose: 'crunch' },
  { name: 'Russian twist', group: 'Κορμός', pose: 'crunch' },
  // Καρδιο
  { name: 'Τρέξιμο', group: 'Καρδιο', pose: 'run' },
  { name: 'Σκοινάκι', group: 'Καρδιο', pose: 'stand' },
  { name: 'Burpees', group: 'Καρδιο', pose: 'pushup' },
  { name: 'Ποδήλατο (ergometer)', group: 'Καρδιο', pose: 'squat' },
];

// Μικρή εικόνα SVG για μια στάση. px είναι το μέγεθος σε pixel.
function exerciseSVG(pose, color, px) {
  const p = POSES[pose] || POSES.stand;
  const seg = (a, b) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
  const d = [seg(p.N, p.P), seg(p.N, p.E1), seg(p.E1, p.W1), seg(p.N, p.E2), seg(p.E2, p.W2),
    seg(p.P, p.K1), seg(p.K1, p.F1), seg(p.P, p.K2), seg(p.K2, p.F2)].join('');
  const bar = p.bar ? `<path d="M${p.bar[0]} ${p.bar[1]}L${p.bar[2]} ${p.bar[3]}" stroke="#101c38" stroke-width="3" stroke-linecap="round"/>` : '';
  const ground = p.g ? `<path d="M6 ${p.g}L94 ${p.g}" stroke="#101c3840" stroke-width="2"/>` : '';
  return `<svg class="thumb" width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="16" fill="${color}1f"/>${bar}${ground}` +
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="${p.H[0]}" cy="${p.H[1]}" r="7" fill="${color}"/></svg>`;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GROUP_COLORS, POSES, EXERCISE_LIB, exerciseSVG };
}
