/** Plain-language text for the result card. No DOM code, so it is tested. */

/** "High", "Medium" or "Low" confidence for a match score between 0 and 1. */
export function confidenceLabel(score) {
  if (score >= 0.8) return 'High confidence';
  if (score >= 0.65) return 'Medium confidence';
  return 'Low confidence';
}

/** The "Why this result" bullets. */
export function whyLines({ weave, repeat, grid }) {
  const percent = Math.round(weave.score * 100);
  const lines = [
    `${percent}% of the ${grid.cols} × ${grid.rows} crossings read match ${weave.best}.`,
    `The pattern repeats every ${repeat.ends} ends × ${repeat.picks} picks.`,
  ];
  if (!weave.recognised) {
    lines.push('This is a best guess, not a firm match. Fix wrong marks on the photo, or zoom in, then check again.');
  }
  return lines;
}
