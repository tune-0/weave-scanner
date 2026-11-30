/** Zoom maths shared by the live camera and the photo view. No DOM code, so it is tested. */

export const PHOTO_ZOOM = { min: 1, max: 4, step: 0.1 };
export const DIGITAL_CAMERA_ZOOM = { min: 1, max: 4, step: 0.1 };
const MAX_HARDWARE_ZOOM = 8; // beyond this a phone camera is mostly blur

/** The centred part of a width x height image that is left at this zoom. */
export function cropRegion(width, height, zoom) {
  const factor = Math.max(1, zoom);
  const cropWidth = width / factor;
  const cropHeight = height / factor;
  return { x: (width - cropWidth) / 2, y: (height - cropHeight) / 2, width: cropWidth, height: cropHeight };
}

export const formatZoom = (zoom) => `${Number(zoom).toFixed(1)}\u00d7`;

/**
 * Zoom range for a camera track. Uses the camera's own zoom (sharper: real optics or sensor crop)
 * when the browser offers it, otherwise falls back to digital zoom.
 */
export function zoomRange(capabilities) {
  const zoom = capabilities?.zoom;
  if (zoom && zoom.max > zoom.min) {
    return { min: zoom.min, max: Math.min(zoom.max, MAX_HARDWARE_ZOOM), step: zoom.step || 0.1, hardware: true };
  }
  return { ...DIGITAL_CAMERA_ZOOM, hardware: false };
}
