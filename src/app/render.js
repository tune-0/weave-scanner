/** Canvas drawing. Reads state, never changes it. */

const GRID_LINE_COLOR = 'rgba(255, 255, 255, 0.3)';
const MARK_RADIUS_RATIO = 0.2;
const MIN_MARK_RADIUS = 2.5;
const DRAFT_WARP_COLOR = '#1c1b19';
const DRAFT_WEFT_COLOR = '#f4f1ea';
const DRAFT_LINE_COLOR = '#9a968c';

/** Draw the straightened photo with a grid and one mark per crossing. */
export function drawPhoto(canvas, sourceCanvas, result) {
  const { size, angle, grid, warpOnTop } = result;
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.translate(size.width / 2, size.height / 2);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.drawImage(sourceCanvas, -sourceCanvas.width / 2, -sourceCanvas.height / 2);
  ctx.restore();

  drawGridLines(ctx, grid, size);
  drawMarks(ctx, grid, warpOnTop);
}

function drawGridLines(ctx, grid, size) {
  ctx.strokeStyle = GRID_LINE_COLOR;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let col = 0; col <= grid.cols; col++) {
    const x = grid.originX + col * grid.pitchX;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size.height);
  }
  for (let row = 0; row <= grid.rows; row++) {
    const y = grid.originY + row * grid.pitchY;
    ctx.moveTo(0, y);
    ctx.lineTo(size.width, y);
  }
  ctx.stroke();
}

/**
 * Warp on top: white square. Weft on top: black circle.
 * Shape and tone both differ, so the marks read on any fabric colour
 * and without relying on colour alone.
 */
function drawMarks(ctx, grid, warpOnTop) {
  const radius = Math.max(MIN_MARK_RADIUS, Math.min(grid.pitchX, grid.pitchY) * MARK_RADIUS_RATIO);
  ctx.lineWidth = 1.25;

  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      const x = grid.originX + (col + 0.5) * grid.pitchX;
      const y = grid.originY + (row + 0.5) * grid.pitchY;
      ctx.beginPath();
      if (warpOnTop[row][col]) {
        ctx.rect(x - radius, y - radius, radius * 2, radius * 2);
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#000';
      } else {
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#000';
        ctx.strokeStyle = '#fff';
      }
      ctx.fill();
      ctx.stroke();
    }
  }
}

/** Which grid cell contains the point (x, y) in photo pixels? Null if outside the grid. */
export function locateCell(grid, x, y) {
  const col = Math.floor((x - grid.originX) / grid.pitchX);
  const row = Math.floor((y - grid.originY) / grid.pitchY);
  const inside = col >= 0 && row >= 0 && col < grid.cols && row < grid.rows;
  return inside ? { col, row } : null;
}

/**
 * Draw one repeat of the weave draft. Colours are fixed (not themed) so that
 * dark always means "warp on top", in light mode, dark mode and the exported PNG.
 */
export function drawDraft(canvas, tile) {
  const picks = tile.length;
  const ends = tile[0].length;
  const cell = Math.max(6, Math.floor(240 / Math.max(ends, picks)));
  canvas.width = ends * cell;
  canvas.height = picks * cell;
  const ctx = canvas.getContext('2d');

  for (let row = 0; row < picks; row++) {
    for (let col = 0; col < ends; col++) {
      ctx.fillStyle = tile[row][col] ? DRAFT_WARP_COLOR : DRAFT_WEFT_COLOR;
      ctx.fillRect(col * cell, row * cell, cell, cell);
    }
  }

  ctx.strokeStyle = DRAFT_LINE_COLOR;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let col = 0; col <= ends; col++) {
    ctx.moveTo(col * cell + 0.5, 0);
    ctx.lineTo(col * cell + 0.5, canvas.height);
  }
  for (let row = 0; row <= picks; row++) {
    ctx.moveTo(0, row * cell + 0.5);
    ctx.lineTo(canvas.width, row * cell + 0.5);
  }
  ctx.stroke();
}
