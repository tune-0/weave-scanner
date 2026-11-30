// Scanner Lab: run the engine on real photos with known weaves and see where it goes wrong.
import { analyzeFabric, listWeaveFamilies, summarizeDraft, weaveFamily } from '../src/engine/index.js';
import { prepareSource } from '../src/app/source.js';

const $ = (id) => document.getElementById(id);
const entries = [];
const FAMILIES = listWeaveFamilies();

function makeRow(file, source) {
  const row = document.createElement('div');
  row.className = 'lab__row';
  const thumb = document.createElement('canvas');
  thumb.width = thumb.height = 96;
  const side = Math.min(source.canvas.width, source.canvas.height);
  thumb.getContext('2d').drawImage(source.canvas, 0, 0, side, side, 0, 0, 96, 96);

  const fields = document.createElement('div');
  const name = document.createElement('strong');
  name.textContent = file.name;
  const bar = document.createElement('div');
  bar.className = 'lab__fields';
  const select = document.createElement('select');
  select.setAttribute('aria-label', `True weave of ${file.name}`);
  select.append(new Option('True weave: unknown', ''), ...FAMILIES.map((family) => new Option(family, family)), new Option('Something else (not in the list)', 'other'));
  const horizontal = document.createElement('label');
  const check = document.createElement('input');
  check.type = 'checkbox';
  horizontal.append(check, ' warp runs left to right');
  bar.append(select, horizontal);
  const result = document.createElement('p');
  result.className = 'lab__result';
  fields.append(name, bar, result);
  row.append(thumb, fields);
  $('rows').append(row);
  return { file, source, select, check, result, outcome: null };
}

function run(entry) {
  const expected = entry.select.value;
  try {
    const analysis = analyzeFabric(entry.source.image, { warpHorizontal: entry.check.checked });
    const { weave, repeat } = summarizeDraft(analysis.draft);
    const detected = weave.recognised ? weaveFamily(weave.name) : 'unrecognised';
    const known = expected && expected !== 'other';
    const pass = known ? detected === expected : expected === 'other' ? !weave.recognised : null;
    entry.outcome = {
      expected, detected, full: weave.name, score: weave.score, pass,
      repeat: `${repeat.ends}x${repeat.picks}`, angle: analysis.angle,
      pitchX: analysis.grid.pitchX, pitchY: analysis.grid.pitchY,
      alternatives: weave.alternatives.map((a) => `${a.name} ${Math.round(a.score * 100)}%`).join('; '),
      warnings: analysis.warnings.join(' '),
    };
    const verdict = pass === null ? '' : pass ? '<span class="lab__pass">PASS</span> ' : '<span class="lab__fail">MISS</span> ';
    entry.result.innerHTML = `${verdict}${weave.name} (${Math.round(weave.score * 100)}%), repeat ${entry.outcome.repeat}, thread ${analysis.grid.pitchX.toFixed(1)} x ${analysis.grid.pitchY.toFixed(1)} px, tilt ${analysis.angle}&deg;`;
    if (entry.outcome.warnings) entry.result.append(document.createElement('br'), entry.outcome.warnings);
  } catch (error) {
    entry.outcome = { expected, detected: 'error', full: error.message, score: 0, pass: expected ? false : null, repeat: '', angle: '', pitchX: '', pitchY: '', alternatives: '', warnings: '' };
    entry.result.innerHTML = `<span class="lab__fail">ERROR</span> `;
    entry.result.append(error.message);
  }
}

function runAll() {
  entries.forEach(run);
  const graded = entries.filter((entry) => entry.outcome?.pass !== null && entry.outcome);
  const passed = graded.filter((entry) => entry.outcome.pass).length;
  $('summary').textContent = graded.length ? `${passed} of ${graded.length} correct (${Math.round((100 * passed) / graded.length)}%)` : 'Choose each photo\u2019s true weave to get a score.';
}

$('files').addEventListener('change', async (event) => {
  for (const file of event.target.files) {
    const bitmap = await createImageBitmap(file);
    entries.push(makeRow(file, prepareSource(bitmap)));
  }
  event.target.value = '';
});
$('run').addEventListener('click', runAll);

$('csv').addEventListener('click', () => {
  const head = ['file', 'true_weave', 'detected', 'full_name', 'match', 'agreement', 'repeat', 'tilt_deg', 'pitch_x_px', 'pitch_y_px', 'alternatives', 'warnings'];
  const quote = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const lines = entries.filter((entry) => entry.outcome).map(({ file, outcome: o }) =>
    [file.name, o.expected, o.detected, o.full, o.pass === null ? '' : o.pass ? 'pass' : 'miss', o.score.toFixed?.(2) ?? o.score, o.repeat, o.angle, o.pitchX, o.pitchY, o.alternatives, o.warnings].map(quote).join(','));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' }));
  link.download = 'scanner-lab-results.csv';
  link.click();
  URL.revokeObjectURL(link.href);
});
