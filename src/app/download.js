/** Offer a file for download. */
export function downloadBlob(filename, blob) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

export function downloadText(filename, text, type = 'text/plain') {
  downloadBlob(filename, new Blob([text], { type }));
}

/** A finger is the main pointer: a phone or tablet, where a share sheet beats a download folder. */
function isTouchDevice() {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

/**
 * Give the user a file. On a phone or tablet that can share files, this opens the share sheet
 * (Files, Drive, Mail, a weaving app...). Everywhere else, or if sharing fails, it downloads.
 *
 * @returns {Promise<'shared' | 'downloaded' | 'cancelled'>}
 */
export async function saveFile(filename, blob, { nav = globalThis.navigator, touch = isTouchDevice() } = {}) {
  if (touch && typeof File === 'function' && nav?.canShare && nav?.share) {
    const file = new File([blob], filename, { type: blob.type });
    if (nav.canShare({ files: [file] })) {
      try {
        await nav.share({ files: [file], title: filename });
        return 'shared';
      } catch (error) {
        if (error?.name === 'AbortError') return 'cancelled'; // the user closed the sheet
        // Any other failure (for example the browser wanted a fresher tap): fall back to a download.
      }
    }
  }
  downloadBlob(filename, blob);
  return 'downloaded';
}

export function saveText(filename, text, type = 'text/plain', options) {
  return saveFile(filename, new Blob([text], { type }), options);
}

/** The toast for a finished save, or '' when the user cancelled and nothing should be said. */
export function savedMessage(result, label, tail = '') {
  if (result === 'cancelled') return '';
  return `${label} ${result === 'shared' ? 'shared' : 'saved'}${tail}`;
}

/** "2/2 twill (Z)" -> "2-2-twill-z" */
export function toFilename(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'weave';
}
