/**
 * The hero's decorative loom: a small swatch that weaves itself pick by pick,
 * then re-weaves into the next pattern. Canvas only; pauses when off screen.
 */

const SIZE = 16; // threads each way
const PICK_MS = 90; // time to weave one pick
const HOLD_MS = 2400; // how long a finished swatch stays
const mod = (value, n) => ((value % n) + n) % n;
const fold = (value, half) => (mod(value, 2 * half) < half ? mod(value, 2 * half) : 2 * half - 1 - mod(value, 2 * half));

const PATTERNS = [
  { name: 'Plain weave', warpUp: (x, y) => (x + y) % 2 === 0 },
  { name: '2/2 twill', warpUp: (x, y) => (x + y) % 4 < 2 },
  { name: '5-end satin', warpUp: (x, y) => mod(x - 2 * y, 5) !== 0 },
  { name: '2/2 basket weave', warpUp: (x, y) => (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0 },
  { name: 'Herringbone twill', warpUp: (x, y) => (fold(x, 4) + y) % 4 < 2 },
  { name: 'Diamond twill', warpUp: (x, y) => (fold(x, 4) + fold(y, 4)) % 4 < 2 },
];

export function mountLoom(canvas, label) {
  const ctx = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let startedAt = 0;
  let frame = 0;

  const current = () => PATTERNS[index];
  const previous = () => PATTERNS[mod(index - 1, PATTERNS.length)];

  function readColors() {
    const style = getComputedStyle(canvas);
    return { warp: style.getPropertyValue('--loom-warp'), weft: style.getPropertyValue('--loom-weft') };
  }

  /** Draw the swatch with `picks` rows woven. Unwoven rows still show the previous pattern. */
  function draw(picks, firstRun) {
    const side = Math.round(canvas.clientWidth * (devicePixelRatio || 1));
    if (canvas.width !== side) canvas.width = canvas.height = side;
    const cell = side / SIZE;
    const colors = readColors();
    ctx.clearRect(0, 0, side, side);

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const woven = y + x / SIZE < picks;
        if (!woven && firstRun) continue;
        const pattern = woven ? current() : previous();
        drawCell(x * cell, y * cell, cell, pattern.warpUp(x, y), colors);
      }
    }
  }

  function drawCell(px, py, cell, warpUp, colors) {
    const gap = cell * 0.1;
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = warpUp ? colors.weft : colors.warp;
    ctx.fillRect(px, py, cell, cell);
    ctx.globalAlpha = 1;
    ctx.fillStyle = warpUp ? colors.warp : colors.weft;
    if (warpUp) ctx.fillRect(px + gap, py, cell - 2 * gap, cell);
    else ctx.fillRect(px, py + gap, cell, cell - 2 * gap);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    if (warpUp) ctx.fillRect(px + cell * 0.42, py, cell * 0.16, cell);
    else ctx.fillRect(px, py + cell * 0.42, cell, cell * 0.16);
  }

  let rounds = 0;
  function tick(now) {
    startedAt ||= now;
    const elapsed = now - startedAt;
    if (elapsed > SIZE * PICK_MS + HOLD_MS) {
      index = (index + 1) % PATTERNS.length;
      startedAt = now;
      rounds++;
      label.textContent = current().name;
    }
    draw(Math.min(SIZE, elapsed / PICK_MS), rounds === 0);
    frame = requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    startedAt = 0;
  }

  function start() {
    if (frame || reducedMotion.matches) return;
    frame = requestAnimationFrame(tick);
  }

  label.textContent = current().name;
  new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop())).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  if (reducedMotion.matches) draw(SIZE, false);
}
