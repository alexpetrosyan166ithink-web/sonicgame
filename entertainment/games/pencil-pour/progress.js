(function (root) {
  "use strict";
  function restore(raw, legacyScores = {}) {
    const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw.scores : legacyScores;
    const scores = {};
    if (source && typeof source === "object" && !Array.isArray(source)) {
      for (const [key, value] of Object.entries(source)) {
        const i = Number(key);
        if (Number.isSafeInteger(i) && i >= 0 && Number.isInteger(value) && value >= 1 && value <= 3) scores[i] = value;
      }
    }
    let unlocked = 0;
    while (scores[unlocked]) unlocked++;
    // Historical jump-to-level completions beyond a gap must be earned in order now.
    for (const key of Object.keys(scores)) if (Number(key) >= unlocked) delete scores[key];
    return { scores, unlocked };
  }
  function canPlay(state, index) { return Number.isSafeInteger(index) && index >= 0 && index <= state.unlocked; }
  function complete(state, index, stars) {
    if (!canPlay(state, index) || !Number.isInteger(stars) || stars < 1 || stars > 3) return false;
    state.scores[index] = Math.max(state.scores[index] || 0, Math.max(1, Math.min(3, Math.floor(stars))));
    while (state.scores[state.unlocked]) state.unlocked++;
    return true;
  }
  root.PourProgress = { restore, canPlay, complete };
})(typeof module !== "undefined" ? module.exports : globalThis);
