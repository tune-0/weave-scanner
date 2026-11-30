import { assessLighting, focusScore, grayFromRgba } from '../engine/index.js';
import { zoomRange } from './zoom.js';

/**
 * Live camera access. No page state lives here: functions take the elements they need.
 *
 * Browsers only allow the camera on HTTPS pages or on localhost.
 */

/** The framing square covers this fraction of the shorter side of the viewfinder. */
const GUIDE_RATIO = 0.78;
const PROBE_SIZE = 160; // pixels, side of the small frame used for live hints
const PROBE_INTERVAL_MS = 350;
const FOCUS_PEAK_DECAY = 0.985; // the "best focus so far" fades slowly, so it adapts to new scenes
const WARM_UP_FRAMES = 3;

export function isCameraSupported() {
  return window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia);
}

/** Side length, in viewfinder pixels, of the framing square. */
export function guideSide(stage) {
  return Math.round(Math.min(stage.clientWidth, stage.clientHeight) * GUIDE_RATIO);
}

/** Open the camera and attach it to `video`. Rejects if permission is refused. */
export async function openStream(video, facingMode) {
  closeStream(video);
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: facingMode }, width: { ideal: 1920 }, height: { ideal: 1080 } },
  });
  video.srcObject = stream;
  await video.play();
  return stream;
}

export function closeStream(video) {
  video.srcObject?.getTracks().forEach((track) => track.stop());
  video.srcObject = null;
  video.dataset.digitalZoom = '1';
  video.style.setProperty('--zoom', '1');
}

export async function hasMultipleCameras() {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((device) => device.kind === 'videoinput').length > 1;
  } catch {
    return false;
  }
}

export function torchSupported(track) {
  return Boolean(track.getCapabilities?.().torch);
}

export function setTorch(track, on) {
  return track.applyConstraints({ advanced: [{ torch: on }] });
}

/** Can this camera focus on a chosen spot? (Android Chrome mostly; iPhones and computers cannot.) */
export function focusSupported(track) {
  const modes = track.getCapabilities?.().focusMode;
  return Array.isArray(modes) && (modes.includes('single-shot') || modes.includes('manual'));
}

/**
 * Where a tap on the viewfinder lands in the camera frame, as 0..1 coordinates.
 * The video is shown with "cover" scaling and may be magnified by digital zoom.
 *
 * @param {{ width: number, height: number }} stage  size of the viewfinder
 * @param {{ x: number, y: number }} tap             tap position inside the viewfinder
 */
export function tapToFramePoint(stage, tap, { videoWidth, videoHeight, digitalZoom = 1 }) {
  const scale = Math.max(stage.width / videoWidth, stage.height / videoHeight);
  const shownWidth = videoWidth * scale;
  const shownHeight = videoHeight * scale;
  // Digital zoom magnifies the picture about the centre of the viewfinder.
  const x = (tap.x - stage.width / 2) / digitalZoom + stage.width / 2;
  const y = (tap.y - stage.height / 2) / digitalZoom + stage.height / 2;
  const clamp = (value) => Math.min(1, Math.max(0, value));
  return {
    x: clamp((x + (shownWidth - stage.width) / 2) / shownWidth),
    y: clamp((y + (shownHeight - stage.height) / 2) / shownHeight),
  };
}

/** Focus once on a point (0..1 in the frame), then go back to continuous focus if the camera offers it. */
export async function focusAt(track, point) {
  const modes = track.getCapabilities?.().focusMode ?? [];
  const mode = modes.includes('single-shot') ? 'single-shot' : 'manual';
  await track.applyConstraints({ advanced: [{ focusMode: mode, pointsOfInterest: [point] }] });
  if (modes.includes('continuous')) {
    setTimeout(() => track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}), 1500);
  }
}

/** The zoom range this camera offers: { min, max, step, hardware }. */
export function cameraZoomRange(track) {
  return zoomRange(track.getCapabilities?.());
}

/** Zoom the live view. Hardware zoom when the camera has it, otherwise magnify the preview and the capture crop. */
export async function setCameraZoom(video, track, range, value) {
  if (range.hardware) {
    video.dataset.digitalZoom = '1';
    video.style.setProperty('--zoom', '1');
    await track.applyConstraints({ advanced: [{ zoom: value }] });
    return;
  }
  video.dataset.digitalZoom = String(value);
  video.style.setProperty('--zoom', String(value));
}

/**
 * The part of the video frame inside the framing square, in video pixels.
 * The video is shown with "cover" scaling, so some of it may be cropped off-screen.
 */
function guideRegion(video, stage) {
  const scale = Math.max(stage.clientWidth / video.videoWidth, stage.clientHeight / video.videoHeight);
  const digitalZoom = Number(video.dataset.digitalZoom) || 1; // the preview is magnified, so less of the frame is inside the square
  const size = guideSide(stage) / scale / digitalZoom;
  return { x: (video.videoWidth - size) / 2, y: (video.videoHeight - size) / 2, size };
}

/** Copy the framed square of the current video frame onto a new canvas, at full camera resolution. */
export function captureFrame(video, stage) {
  const { x, y, size } = guideRegion(video, stage);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.round(size);
  canvas.getContext('2d').drawImage(video, x, y, size, size, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Every moment, look at the framed square and report lighting and focus.
 * Focus is judged against the best recent frame, because "sharp" depends on the fabric.
 *
 * @param {(status: { lighting: string, inFocus: boolean }) => void} onStatus
 * @returns {() => void} stop function
 */
export function watchFrame(video, stage, onStatus) {
  const probe = document.createElement('canvas');
  probe.width = probe.height = PROBE_SIZE;
  const ctx = probe.getContext('2d', { willReadFrequently: true });
  let bestFocus = 0;
  let frames = 0;

  const timer = setInterval(() => {
    if (!video.videoWidth) return;
    const { x, y, size } = guideRegion(video, stage);
    ctx.drawImage(video, x, y, size, size, 0, 0, PROBE_SIZE, PROBE_SIZE);
    const gray = grayFromRgba(ctx.getImageData(0, 0, PROBE_SIZE, PROBE_SIZE).data, PROBE_SIZE, PROBE_SIZE);

    const focus = focusScore(gray);
    bestFocus = Math.max(bestFocus * FOCUS_PEAK_DECAY, focus);
    frames++;
    onStatus({
      lighting: assessLighting(gray).state,
      inFocus: frames >= WARM_UP_FRAMES && focus >= bestFocus * 0.85,
    });
  }, PROBE_INTERVAL_MS);

  return () => clearInterval(timer);
}

/** A plain-language explanation for a camera failure. */
export function describeCameraError(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera access was blocked. Allow the camera for this site in your browser settings, or choose an image instead.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera was found on this device. You can choose an image instead.';
    case 'NotReadableError':
      return 'The camera is in use by another app. Close it and try again, or choose an image instead.';
    default:
      return 'The camera could not be started. You can choose an image instead.';
  }
}
