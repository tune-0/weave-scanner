import assert from 'node:assert/strict';
import test from 'node:test';
import { WEAVES } from '../src/app/catalog.js';
import { DIAGRAMS, PALETTE, renderDiagram, weaveDiagram, weaveVariants } from '../src/app/diagrams.js';

test('every weave in the guide has a diagram and card text', () => {
  for (const weave of WEAVES) {
    assert.ok(DIAGRAMS[weave.id], `diagram for ${weave.id}`);
    assert.ok(weave.title && weave.aka && weave.examples && weave.care, `card text for ${weave.id}`);
  }
});

test('every diagram renders a well-formed SVG', () => {
  for (const weave of WEAVES) {
    const svg = weaveDiagram(weave.id, weave.title);
    assert.match(svg, /^<svg class="wd" viewBox="0 0 \d+ \d+"/, weave.id);
    assert.ok(svg.endsWith('</svg>'), weave.id);
    assert.ok(!svg.includes('NaN') && !svg.includes('undefined'), weave.id);
    for (const variant of weaveVariants(weave.id)) assert.ok(variant.svg.includes('<rect'), `${weave.id} ${variant.label}`);
  }
});

test('a plain weave alternates warp and weft', () => {
  const svg = renderDiagram({ tile: { w: 2, h: 2, on: (x, y) => (x + y) % 2 === 0 } });
  const count = (colour) => svg.split(`fill="${colour}"`).length - 1;
  const warp = count(PALETTE.warp);
  const weft = count(PALETTE.weft);
  assert.ok(warp > 0, 'warp cells are drawn');
  assert.equal(warp, weft);
});
