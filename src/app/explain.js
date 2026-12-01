/** Plain-language text for the result card. No DOM code, so it is tested. */

/**
 * Random marks agree with the best library weave about half the time on a big photo, but more on a small one,
 * because there are fewer crossings to disagree. Measured: about 0.5 + 2.3 / sqrt(crossings) at the 99th percentile.
 * Scores below this say little, so they are called low confidence however close to a weave they look.
 */
export function lowConfidenceBelow(crossings = Infinity) {
  return Math.max(0.65, 0.5 + 2.3 / Math.sqrt(crossings) + 0.03);
}

/** Badge text for a result. */
export function guessLabel({ recognised, score }, crossings) {
  if (recognised) return 'Recognised';
  return score < lowConfidenceBelow(crossings) ? 'Low-confidence guess' : 'Best guess';
}

/** "High", "Medium" or "Low" confidence for a match score between 0 and 1, given how many crossings were read. */
export function confidenceLabel(score, crossings) {
  if (score < lowConfidenceBelow(crossings)) return 'Low confidence';
  return score >= 0.8 ? 'High confidence' : 'Medium confidence';
}

/** The "Why this result" bullets. */
export function whyLines({ weave, repeat, grid }) {
  const percent = Math.round(weave.score * 100);
  const lines = [
    `${percent}% of the ${grid.cols} × ${grid.rows} crossings read match ${weave.best}.`,
    `The pattern repeats every ${repeat.ends} ends × ${repeat.picks} picks.`,
  ];
  if (!weave.recognised && weave.score < lowConfidenceBelow(grid.cols * grid.rows)) {
    lines.push('This is not much better than chance for this many crossings. Treat it as a rough guess: zoom in, use even light, fix wrong marks, or try Identify.');
  } else if (!weave.recognised) {
    lines.push('This is a best guess, not a firm match. Fix wrong marks on the photo, or zoom in, then check again.');
  }
  return lines;
}

/**
 * What the check of other photo areas says. `check` comes from `compareAreas`.
 * Returns the line to show, plus a caution when most areas disagree with the match.
 */
export function areaCheckText({ readable, agree, topOther, otherCount }) {
  if (readable < 2) return { line: null, caution: null };
  const line = agree === readable ? `All ${readable} other areas of the photo read as the same weave.` : `${agree} of ${readable} other areas of the photo read as the same weave.`;
  const outvoted = otherCount >= 2 && otherCount > agree;
  const caution = outvoted ? `Most other areas of the photo read as ${topOther}. This match may be wrong, so check the marks or try a closer photo.` : null;
  return { line, caution };
}
