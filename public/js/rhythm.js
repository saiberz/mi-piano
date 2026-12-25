// Rhythms for the drum game, and how his are compared with them. No browser APIs here (see scripts/data-check.mjs).

// Beats of each hit. The last one only tells how long the rhythm lasts.
export const RHYTHMS = [
  [[1, 1, 1, 1], [1, 1, 2], [2, 1, 1], [1, 2, 1]],
  [[0.5, 0.5, 1, 2], [1, 0.5, 0.5, 2], [1, 1, 0.5, 0.5, 1], [2, 0.5, 0.5, 1]],
  [[1.5, 0.5, 2], [1.5, 0.5, 1, 1], [0.5, 0.5, 1, 0.5, 0.5, 1], [1, 0.5, 0.5, 0.5, 0.5, 1], [0.5, 0.5, 0.5, 0.5, 2]],
];

const TOLERANCE = 0.32; // of each gap; tight enough that even hits don't pass for an uneven rhythm

// beats: the rhythm. times: when he hit, in ms. Returns, for each gap between hits, whether it's right.
// Only the proportions count: he can play it slower or faster than the example.
export function compareRhythm(beats, times) {
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  const wanted = beats.slice(0, gaps.length);
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const beat = sum(gaps) / sum(wanted); // his own speed
  return gaps.map((g, i) => Math.abs(g / beat - wanted[i]) <= wanted[i] * TOLERANCE);
}
