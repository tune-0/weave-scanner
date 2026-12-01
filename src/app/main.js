import {
  CLEAN_REPEAT_AGREEMENT,
  analyzeAuto,
  analyzeFabric,
  compareAreas,
  flipCrossing,
  readAreas,
  summarizeDraft,
  threadsPerCm,
  toCsv,
  toWif,
} from '../engine/index.js';
import {
  cameraZoomRange,
  captureFrame,
  closeStream,
  describeCameraError,
  focusAt,
  focusSupported,
  guideSide,
  hasMultipleCameras,
  isCameraSupported,
  openStream,
  setCameraZoom,
  setTorch,
  tapToFramePoint,
  torchSupported,
  watchFrame,
} from './camera.js';
import { mountLoom } from './loom.js';
import { mountGuide } from './guide.js';
import { mountHistory } from './history.js';
import { mountIdentify } from './identify.js';
import { saveFile, saveText, savedMessage, toFilename } from './download.js';
import { mountWifPreview } from './wifpreview.js';
import { catalogEntryFor } from './catalog.js';
import { areaCheckText, confidenceLabel, guessLabel, whyLines } from './explain.js';
import { formatPerCm } from './records.js';
import { drawDraft, drawPhoto, locateCell } from './render.js';
import { createSampleCanvas } from './sample.js';
import { keepOriginal, prepareSource } from './source.js';
import { addEntry, loadLibrary, MAX_ENTRIES, removeEntry, tileToStrings, willDropOldest } from './storage.js';
import { formatZoom } from './zoom.js';
import { printSheet, sheetModel } from './printsheet.js';
import { tabFromHash, weaveFromHash } from './route.js';

const $ = (id) => document.getElementById(id);

const els = {
  status: $('status'),
  install: $('install'),
  message: $('message'),
  toast: $('toast'),
  hero: $('hero'),
  cameraInput: $('camera-input'),
  fileInput: $('file-input'),
  result: $('result'),
  photoZoom: $('photo-zoom'),
  photoZoomLabel: $('photo-zoom-label'),
  photo: $('photo'),
  draft: $('draft'),
  shiftX: $('shift-x'),
  shiftY: $('shift-y'),
  angle: $('angle'),
  angleLabel: $('angle-label'),
  autoAngle: $('auto-angle'),
  warpHorizontal: $('warp-horizontal'),
  weaveName: $('weave-name'),
  seeGuide: $('see-guide'),
  weaveBadge: $('weave-badge'),
  weaveDetail: $('weave-detail'),
  weaveAreas: $('weave-areas'),
  meter: document.querySelector('.meter'),
  meterFill: $('meter-fill'),
  confidenceLabel: $('confidence-label'),
  confidenceValue: $('confidence-value'),
  whyList: $('why-list'),
  weaveFacts: $('weave-facts'),
  warnings: $('warnings'),
  alternatives: $('alternatives'),
  repeat: $('repeat'),
  threadsInView: $('threads-in-view'),
  endsPerCm: $('ends-per-cm'),
  picksPerCm: $('picks-per-cm'),
  fieldOfView: $('field-of-view'),
  save: $('save'),
  saveLabel: $('save-label'),
  historyCount: $('history-count'),
  camera: {
    dialog: $('camera'),
    stage: $('camera-stage'),
    video: $('camera-video'),
    guide: $('camera-guide'),
    hint: $('camera-hint'),
    torch: $('camera-torch'),
    focusRing: $('camera-focus'),
    flip: $('camera-flip'),
    zoomRow: $('camera-zoom-row'),
    zoom: $('camera-zoom'),
    zoomLabel: $('camera-zoom-label'),
  },
};

/** The photo being analysed, the latest analysis, and its summary. */
const state = {
  original: null,
  source: null,
  result: null,
  summary: null,
  hasScrolled: false,
  savedId: null,
  autoZoom: null, // the zoom chosen automatically for this photo, or null when the person set it
  areas: null, // what four separate areas of the photo read as, for the cross-check
  areasFor: null, // the source and warp direction those areas were read from
  areaCaution: null, // a caution when most areas disagree with the match
};

/** Set once the History module and the WIF preview are mounted, at the bottom of this file. */
let historyTab = null;
let guide = null;
let wifPreview = null;

/** The live camera: which way it faces, its video track, and the hint loop. */
const camera = { facing: 'environment', track: null, torchOn: false, stopWatching: null, zoomRange: null, canFocus: false };

/* ---------- Status, install, offline support ---------- */

function showConnection() {
  els.status.textContent = navigator.onLine ? 'Online' : 'Offline';
}

/** iPhones and iPads (including iPadOS, which reports itself as a Mac) that have not installed the app yet. */
function needsIosInstallHint() {
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  return isIos && !installed;
}

function setupInstall() {
  if (needsIosInstallHint()) {
    // iOS has no install prompt to trigger, so the button explains the manual steps instead.
    els.install.hidden = false;
    els.install.addEventListener('click', () => $('ios-install').showModal());
    return;
  }
  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    els.install.hidden = false;
  });
  els.install.addEventListener('click', async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    installPrompt = null;
    els.install.hidden = true;
  });
}

/**
 * The service worker caches files for offline use. On localhost it would also
 * serve stale code while you edit, so it is off there unless you add ?sw=1.
 */
function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (isLocal && !new URLSearchParams(location.search).has('sw')) return;
  // A controller already in charge means this is an update, not the first install.
  const hadController = Boolean(navigator.serviceWorker.controller);
  let updateShown = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || updateShown) return;
    updateShown = true;
    $('update').hidden = false; // never reload on its own: the user may be in the middle of a scan
  });
  $('update-reload').addEventListener('click', () => location.reload());

  navigator.serviceWorker
    .register('sw.js')
    .then((registration) => {
      // An installed app is rarely closed, so look for a new version each time it is opened again.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      });
    })
    .catch((error) => console.warn('Offline mode unavailable:', error));
}

/* ---------- Messages ---------- */

const TOAST_MS = 2200;
let toastTimer = 0;

/** A short confirmation that fades away. Announced to screen readers. */
function notify(text) {
  els.toast.textContent = text;
  els.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), TOAST_MS);
}

/** `home` shows the full welcome; `result` compacts it so the result leads. */
function setView(view) {
  document.body.dataset.view = view;
}

function setBusy(busy) {
  document.body.toggleAttribute('data-busy', busy);
}

function showMessage(text) {
  els.message.textContent = text;
  els.message.hidden = false;
  els.message.scrollIntoView({ block: 'nearest' });
}

function clearMessage() {
  els.message.hidden = true;
}

/* ---------- Live camera ---------- */

const HINTS = {
  dark: 'Too dark. Add more light.',
  bright: 'Too bright. Reduce glare.',
  flat: 'Point the camera at the fabric.',
  soft: 'Hold steady until it sharpens.',
  ready: 'Looks sharp. Tap the shutter.',
};

/**
 * Take photo: use the live camera where the browser allows it. Otherwise
 * (no camera API, or an insecure page) fall back to the file input, which
 * opens the camera app on phones and a file picker on computers.
 */
async function openCamera() {
  clearMessage();
  if (!isCameraSupported()) {
    els.cameraInput.click();
    return;
  }

  const { dialog, hint } = els.camera;
  hint.textContent = 'Starting camera…';
  dialog.showModal();
  try {
    await startCamera();
  } catch (error) {
    closeCamera();
    showMessage(describeCameraError(error));
  }
}

async function startCamera() {
  const { video, stage, torch, flip } = els.camera;
  const stream = await openStream(video, camera.facing);
  [camera.track] = stream.getVideoTracks();
  camera.torchOn = false;

  video.classList.toggle('is-mirrored', camera.track.getSettings().facingMode === 'user');
  layoutGuide();
  torch.hidden = !torchSupported(camera.track);
  camera.canFocus = focusSupported(camera.track) && camera.facing === 'environment';
  await setupCameraZoom();
  torch.setAttribute('aria-pressed', 'false');
  flip.hidden = !(await hasMultipleCameras());

  camera.stopWatching?.();
  camera.stopWatching = watchFrame(video, stage, showHint);
}

/** Show the zoom slider with the range this camera offers, starting at no zoom. */
async function setupCameraZoom() {
  const { video, zoom, zoomLabel, zoomRow } = els.camera;
  camera.zoomRange = cameraZoomRange(camera.track);
  const { min, max, step } = camera.zoomRange;
  Object.assign(zoom, { min, max, step, value: min });
  zoomLabel.textContent = formatZoom(min);
  zoomRow.hidden = false;
  try {
    await setCameraZoom(video, camera.track, camera.zoomRange, min);
  } catch {
    zoomRow.hidden = true; // the camera refused zoom: leave it out rather than show a dead slider
  }
}

async function changeCameraZoom() {
  const { video, zoom, zoomLabel } = els.camera;
  const value = Number(zoom.value);
  zoomLabel.textContent = formatZoom(value);
  try {
    await setCameraZoom(video, camera.track, camera.zoomRange, value);
  } catch {
    els.camera.zoomRow.hidden = true;
  }
}

function layoutGuide() {
  const { guide, stage } = els.camera;
  const side = guideSide(stage);
  guide.style.width = guide.style.height = `${side}px`;
}

function showHint({ lighting, inFocus }) {
  const { hint, guide } = els.camera;
  const key = lighting !== 'ok' ? lighting : inFocus ? 'ready' : 'soft';
  hint.textContent = HINTS[key];
  guide.classList.toggle('is-ready', key === 'ready');
}

function closeCamera() {
  camera.stopWatching?.();
  camera.stopWatching = null;
  closeStream(els.camera.video);
  camera.track = null;
  els.camera.zoomRow.hidden = true;
  if (els.camera.dialog.open) els.camera.dialog.close();
}

/** Tap the viewfinder to focus there, where the camera allows it. */
async function focusOnTap(event) {
  const { stage, video, focusRing } = els.camera;
  if (!camera.canFocus || !camera.track || !video.videoWidth) return;
  if (event.target.closest('.zoom--camera, .camera__hint')) return;

  const box = stage.getBoundingClientRect();
  const tap = { x: event.clientX - box.left, y: event.clientY - box.top };
  focusRing.style.left = `${tap.x}px`;
  focusRing.style.top = `${tap.y}px`;
  focusRing.classList.remove('is-on');
  void focusRing.offsetWidth; // restart the animation on a quick second tap
  focusRing.classList.add('is-on');

  const point = tapToFramePoint(box, tap, {
    videoWidth: video.videoWidth,
    videoHeight: video.videoHeight,
    digitalZoom: Number(video.dataset.digitalZoom) || 1,
  });
  try {
    await focusAt(camera.track, point);
  } catch {
    camera.canFocus = false; // this camera does not take a focus point after all: stop offering it
    focusRing.classList.remove('is-on');
  }
}

function takePhoto() {
  const { video, stage } = els.camera;
  if (!video.videoWidth) return;
  navigator.vibrate?.(12);
  const frame = captureFrame(video, stage);
  closeCamera();
  useSource(frame);
}

async function flipCamera() {
  camera.facing = camera.facing === 'environment' ? 'user' : 'environment';
  try {
    await startCamera();
  } catch (error) {
    closeCamera();
    showMessage(describeCameraError(error));
  }
}

async function toggleTorch() {
  if (!camera.track) return;
  camera.torchOn = !camera.torchOn;
  try {
    await setTorch(camera.track, camera.torchOn);
    els.camera.torch.setAttribute('aria-pressed', String(camera.torchOn));
  } catch {
    camera.torchOn = false;
  }
}

/* ---------- Loading a photo ---------- */

async function openFile(file) {
  if (!file) return;
  try {
    const bitmap = await createImageBitmap(file);
    useSource(bitmap);
    bitmap.close();
  } catch {
    showMessage('That file could not be opened as an image.');
  }
}

function useSource(drawable) {
  state.original = keepOriginal(drawable);
  els.photoZoom.value = 1;
  els.photoZoomLabel.textContent = formatZoom(1);
  state.source = prepareSource(state.original);
  state.hasScrolled = false;
  state.savedId = null;
  state.autoZoom = null;
  resetControls();
  runAnalysis({ auto: true });
}

/** Re-read the middle of the original photo at the chosen zoom, at full detail. */
function changePhotoZoom() {
  if (!state.original) return;
  state.source = prepareSource(state.original, Number(els.photoZoom.value));
  state.autoZoom = null; // the person chose this zoom
  state.hasScrolled = true;
  resetControls();
  runAnalysis();
}

function resetControls() {
  els.shiftX.value = 0;
  els.shiftY.value = 0;
  els.angle.value = 0;
  els.autoAngle.checked = true;
  els.warpHorizontal.checked = false;
}

/* ---------- Analysis ---------- */

function readOptions() {
  return {
    angle: els.autoAngle.checked ? 'auto' : Number(els.angle.value),
    shiftX: Number(els.shiftX.value),
    shiftY: Number(els.shiftY.value),
    warpHorizontal: els.warpHorizontal.checked,
  };
}

/** `auto`: a newly opened photo, so pick the zoom as well. Otherwise re-read the current zoom. */
function runAnalysis({ auto = false } = {}) {
  if (!state.source) return;
  clearMessage();
  els.status.textContent = 'Analysing…';
  setBusy(true);

  // Let the browser paint the status before the heavy work blocks it.
  setTimeout(() => {
    try {
      if (auto) {
        const found = analyzeAuto((zoom) => prepareSource(state.original, zoom), readOptions());
        state.source = found.source;
        state.result = found.result;
        state.autoZoom = found.zoom > 1 ? found.zoom : null;
        els.photoZoom.value = found.zoom;
        els.photoZoomLabel.textContent = formatZoom(found.zoom);
      } else {
        state.result = analyzeFabric(state.source.image, readOptions());
      }
      readAreasOnce();
      els.result.hidden = false;
      setView('result');
      showAngle();
      renderResult();
      if (!state.hasScrolled) {
        els.result.scrollIntoView();
        state.hasScrolled = true;
      }
    } catch (error) {
      showMessage(error.message);
    } finally {
      setBusy(false);
      showConnection();
    }
  }, 30);
}

/** Read the four check areas once per photo and warp direction (shifting the grid does not change them). */
function readAreasOnce() {
  const key = `${state.result.warpHorizontal}`;
  if (state.areasFor?.source === state.source && state.areasFor.key === key) return;
  state.areas = readAreas(state.source.image, { warpHorizontal: state.result.warpHorizontal });
  state.areasFor = { source: state.source, key };
}

function showAngle() {
  const { angle } = state.result;
  if (els.autoAngle.checked) els.angle.value = angle;
  els.angleLabel.textContent = els.autoAngle.checked ? `auto, ${angle}°` : `${angle}°`;
}

/* ---------- Showing the result ---------- */

function renderResult() {
  const { result } = state;
  state.summary = summarizeDraft(result.draft);
  const { repeat, weave } = state.summary;
  const percent = Math.round(weave.score * 100);

  drawPhoto(els.photo, state.source.canvas, result);
  drawDraft(els.draft, repeat.tile);
  wifPreview?.refresh();

  const entry = catalogEntryFor(weave.best);
  els.seeGuide.hidden = !entry;
  if (entry) els.seeGuide.href = `#guide/${entry.id}`;
  els.weaveName.textContent = entry ? entry.title : weave.best;
  const crossings = result.grid.cols * result.grid.rows;
  els.weaveBadge.textContent = guessLabel(weave, crossings);
  els.weaveBadge.classList.toggle('is-low', !weave.recognised);
  els.weaveDetail.textContent = !weave.recognised
    ? `Closest match: ${weave.best}`
    : entry && weave.best.toLowerCase() === entry.title.toLowerCase()
      ? entry.aka
      : weave.best;
  const areaText = areaCheckText(compareAreas(state.areas ?? [], weave.best));
  els.weaveAreas.textContent = areaText.line ?? '';
  els.weaveAreas.hidden = !areaText.line;
  state.areaCaution = areaText.caution;
  els.meterFill.style.setProperty('--v', percent);
  els.meter.classList.toggle('is-low', !weave.recognised);
  els.confidenceLabel.textContent = confidenceLabel(weave.score, crossings);
  els.confidenceValue.textContent = `${percent}%`;
  els.whyList.replaceChildren(...whyLines({ weave, repeat, grid: result.grid }).map((text) => textItem(text)));
  els.alternatives.replaceChildren(...weave.types.map((type, index) => createMatchRow(type, index === 0)));
  renderFacts(entry);

  els.repeat.textContent = `${repeat.ends} ends × ${repeat.picks} picks`;
  els.threadsInView.textContent = `${result.grid.cols} × ${result.grid.rows}`;
  renderThreadCounts();
  renderWarnings();
  setSaveState(false);
}

/** One bar in the weave-types list. The best one is marked. */
function createMatchRow({ name, score }, isBest = false) {
  const percent = Math.round(score * 100);
  const row = document.createElement('li');
  row.classList.toggle('is-best', isBest);
  const fill = document.createElement('span');
  fill.className = 'bars__fill';
  fill.style.setProperty('--v', percent);
  const track = document.createElement('span');
  track.className = 'bars__track';
  track.append(fill);
  row.append(textSpan('bars__name', name), textSpan('bars__value', `${percent}%`), track);
  return row;
}

function textItem(text) {
  const item = document.createElement('li');
  item.textContent = text;
  return item;
}

/** How to recognise it, example fabrics and care, from the guide. */
function renderFacts(entry) {
  els.weaveFacts.hidden = !entry;
  if (!entry) return;
  const fact = (label, text, className = '') => {
    const group = document.createElement('div');
    group.className = className;
    const term = document.createElement('dt');
    term.className = 'label';
    term.textContent = label;
    const detail = document.createElement('dd');
    detail.textContent = text;
    group.append(term, detail);
    return group;
  };
  els.weaveFacts.replaceChildren(
    fact('How to recognise', entry.tell),
    fact('Example fabrics', entry.examples),
    fact('Care', entry.care, 'facts__wide'),
  );
}

function textSpan(className, text) {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
}

function renderWarnings() {
  const notes = [...state.result.warnings];
  if (state.autoZoom) {
    notes.unshift(`Zoomed in ${formatZoom(state.autoZoom)} automatically so each thread is wide enough to read. Use the Zoom slider to change it.`);
  }
  if (state.areaCaution) notes.push(state.areaCaution);
  if (state.summary.repeat.agreement < CLEAN_REPEAT_AGREEMENT) {
    notes.push('The repeat is not a clean fit, so some crossings are probably misread. Tap wrong marks to fix them, or adjust the grid position.');
  }
  els.warnings.replaceChildren(
    ...notes.map((text) => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }),
  );
}

/** Ends and picks per cm for the current scan, or null until the photo width is entered. */
function currentCounts() {
  return threadsPerCm(
    state.result.grid,
    state.source.image.width,
    parseFloat(els.fieldOfView.value),
    state.result.warpHorizontal,
  );
}

function renderThreadCounts() {
  const counts = currentCounts();
  els.endsPerCm.textContent = counts ? formatPerCm(counts.ends) : 'n/a';
  els.picksPerCm.textContent = counts ? formatPerCm(counts.picks) : 'n/a';
}

/* ---------- Manual correction ---------- */

function flipMarkAt(event) {
  if (!state.result) return;
  const bounds = els.photo.getBoundingClientRect();
  const scale = els.photo.width / bounds.width;
  const cell = locateCell(state.result.grid, (event.clientX - bounds.left) * scale, (event.clientY - bounds.top) * scale);
  if (!cell) return;
  state.result = flipCrossing(state.result, cell.col, cell.row);
  renderResult();
}

/* ---------- Export and library ---------- */

async function exportAs(kind) {
  if (!state.summary) return;
  const { repeat, weave } = state.summary;
  const base = weave.recognised ? toFilename(weave.name) : 'weave';
  let result;
  if (kind === 'wif') result = await saveText(`${base}.wif`, toWif(repeat.tile));
  if (kind === 'csv') result = await saveText(`${base}.csv`, toCsv(repeat.tile), 'text/csv');
  if (kind === 'png') {
    const blob = await new Promise((resolve) => els.draft.toBlob(resolve));
    if (blob) result = await saveFile(`${base}.png`, blob);
  }
  const message = savedMessage(result, kind.toUpperCase(), kind === 'wif' ? '. Opens in weaving software.' : '');
  if (message) notify(message);
}

/** One printable page (Save as PDF in the print dialog) for the scan on screen. */
function exportPdf() {
  if (!state.summary) return;
  const { repeat, weave } = state.summary;
  const crossings = state.result.grid.cols * state.result.grid.rows;
  printSheet(
    sheetModel({
      title: weave.recognised ? weave.name : `${weave.best} (best guess)`,
      whenText: new Date().toLocaleDateString(undefined, { dateStyle: 'long' }),
      status: guessLabel(weave, crossings),
      weaveName: weave.best,
      matchPercent: Math.round(weave.score * 100),
      repeat,
      counts: currentCounts(),
      tile: repeat.tile,
      photoSrc: els.photo.toDataURL('image/jpeg', 0.85),
      draftSrc: els.draft.toDataURL('image/png'),
    }),
  );
}

/** The Save button reads "Saved" until the scan changes (a corrected mark, a new grid position). */
function setSaveState(saved) {
  els.save.disabled = saved;
  els.saveLabel.textContent = saved ? 'Saved' : 'Save';
}

function saveToLibrary() {
  if (!state.summary) return;
  const thumbnail = document.createElement('canvas');
  thumbnail.width = 160;
  thumbnail.height = Math.round((els.photo.height / els.photo.width) * 160);
  thumbnail.getContext('2d').drawImage(els.photo, 0, 0, thumbnail.width, thumbnail.height);

  const { repeat, weave } = state.summary;
  const counts = currentCounts();
  const now = new Date();
  const id = now.getTime();

  // Saving a corrected scan replaces the earlier save of the same photo.
  if (state.savedId) removeEntry(state.savedId);
  const dropsOldest = willDropOldest(loadLibrary());
  const saved = addEntry({
    id,
    name: weave.recognised ? weave.name : weave.best, // a guess is saved by its closest match and flagged "Needs check"
    date: now.toISOString().slice(0, 10),
    savedAt: now.toISOString(),
    thumbnail: thumbnail.toDataURL('image/jpeg', 0.6),
    tile: tileToStrings(repeat.tile),
    recognised: weave.recognised,
    score: weave.score,
    ends: repeat.ends,
    picks: repeat.picks,
    counts: counts ? { ends: counts.ends, picks: counts.picks } : null,
  });
  historyTab.refresh();
  if (saved) {
    state.savedId = id;
    setSaveState(true);
    notify(dropsOldest ? `Saved. History keeps ${MAX_ENTRIES} scans, so the oldest was removed. Use Back up to keep more.` : 'Saved to History');
  } else {
    state.savedId = null;
    showMessage('Could not save. Browser storage is full or blocked.');
  }
}

function scanAgain() {
  window.scrollTo({ top: 0 });
  els.result.hidden = true;
  setView('home');
  state.source = null;
  state.result = null;
  state.areas = null;
  state.areasFor = null;
  state.summary = null;
  state.savedId = null;
}

/* ---------- Tabs ---------- */

// The current tab lives in the URL hash (#scan, #history, ...). That makes the
// Back button, reloads and the installed app's shortcuts all work.

/** Slide the tab underline under the current tab. */
function moveTabIndicator() {
  const current = document.querySelector('#tabs [aria-current]');
  if (!current) return;
  $('tabs').style.setProperty('--x', current.offsetLeft);
  $('tabs').style.setProperty('--w', current.offsetWidth);
}

function showTab(tab, { animate = true } = {}) {
  const apply = () => {
    document.body.dataset.tab = tab;
    for (const button of document.querySelectorAll('#tabs button')) {
      if (button.dataset.tab === tab) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    moveTabIndicator();
    window.scrollTo({ top: 0 });
  };
  // A view transition cross-fades the panels and glides the indicator. Older browsers just switch.
  const canAnimate = animate && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canAnimate) document.startViewTransition(apply);
  else apply();
}

/** When the hash names a Guide card (#guide/twill), scroll to it once the tab has switched. */
function showGuideCard() {
  const id = weaveFromHash(location.hash);
  if (id && guide) setTimeout(() => guide.focus(id), 120);
}

/** Go to a tab. Changing the hash fires `hashchange`, which does the switching. */
function goToTab(tab) {
  if (tab === document.body.dataset.tab) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  navigator.vibrate?.(8);
  location.hash = tab;
}

function showBadge(count) {
  els.historyCount.hidden = count === 0;
  els.historyCount.textContent = count > 99 ? '99+' : String(count);
  els.historyCount.closest('button').setAttribute('aria-label', count ? `History, ${count} saved` : 'History');
}

/* ---------- Drag and drop (desktop, flatbed scans) ---------- */

function bindDropZone() {
  const zone = els.hero;
  const setActive = (active) => zone.classList.toggle('is-dragging', active);
  zone.addEventListener('dragover', (event) => {
    event.preventDefault();
    setActive(true);
  });
  zone.addEventListener('dragleave', () => setActive(false));
  zone.addEventListener('drop', (event) => {
    event.preventDefault();
    setActive(false);
    openFile(event.dataTransfer.files[0]);
  });
}

/* ---------- Wiring ---------- */

function bindEvents() {
  $('take-photo').addEventListener('click', openCamera);
  $('choose-file').addEventListener('click', () => els.fileInput.click());
  $('sample').addEventListener('click', () => useSource(createSampleCanvas()));
  $('scan-again').addEventListener('click', scanAgain);

  for (const input of [els.cameraInput, els.fileInput]) {
    input.addEventListener('change', () => {
      openFile(input.files[0]);
      input.value = '';
    });
  }

  const { dialog, torch, flip } = els.camera;
  $('camera-shutter').addEventListener('click', takePhoto);
  els.camera.stage.addEventListener('click', focusOnTap);
  $('camera-close').addEventListener('click', closeCamera);
  dialog.addEventListener('close', closeCamera); // also runs on Esc
  torch.addEventListener('click', toggleTorch);
  flip.addEventListener('click', flipCamera);
  els.camera.zoom.addEventListener('input', changeCameraZoom);
  els.photoZoom.addEventListener('input', () => (els.photoZoomLabel.textContent = formatZoom(els.photoZoom.value)));
  els.photoZoom.addEventListener('change', changePhotoZoom);
  window.addEventListener('resize', () => dialog.open && layoutGuide());

  for (const control of [els.shiftX, els.shiftY, els.warpHorizontal, els.autoAngle, els.angle]) {
    control.addEventListener('change', runAnalysis);
  }
  els.angle.addEventListener('input', () => {
    els.autoAngle.checked = false;
    els.angleLabel.textContent = `${els.angle.value}°`;
  });

  els.photo.addEventListener('click', flipMarkAt);
  els.fieldOfView.addEventListener('input', () => state.result && renderThreadCounts());

  $('export-wif').addEventListener('click', () => exportAs('wif'));
  $('export-pdf').addEventListener('click', exportPdf);
  $('export-csv').addEventListener('click', () => exportAs('csv'));
  $('export-png').addEventListener('click', () => exportAs('png'));
  els.save.addEventListener('click', saveToLibrary);

  bindDropZone();
  $('tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('button')?.dataset.tab;
    if (tab) goToTab(tab);
  });
  window.addEventListener('hashchange', () => {
    showTab(tabFromHash(location.hash));
    showGuideCard();
  });

  window.addEventListener('online', showConnection);
  window.addEventListener('offline', showConnection);
}

setView('home');
mountLoom($('loom-canvas'), $('loom-name'));
mountIdentify($('identify-body'));
guide = mountGuide($('guide-list'), $('guide-search'));
historyTab = mountHistory({
  onStart: () => goToTab('scan'),
  onSeeAll: () => goToTab('history'),
  onChange: showBadge,
  notify,
});
wifPreview = mountWifPreview($('wif-preview'), $('wif-body'), () => state.summary?.repeat.tile);
showTab(tabFromHash(location.hash), { animate: false });
showGuideCard();
requestAnimationFrame(moveTabIndicator);
window.addEventListener('resize', moveTabIndicator);
showConnection();
setupInstall();
registerServiceWorker();
bindEvents();
